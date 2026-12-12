<script setup>
// The app shell: names, ringing, choosing a game, eliminations and the winner.
// The mini-games draw inside #gWidget using the code in games.js.
import { computed, onMounted, reactive, ref, watch } from 'vue'
import VoiceAnswer from './components/VoiceAnswer.vue'
import FeudRound from './components/FeudRound.vue'
import { GAMES } from './games.js'
import { $, b, pick, shuffle, store, vib, main, sfx, tone, A, unlockAll, speak, stopVoice, setVoiceOn, voiceOn, startRing, stopRing, vibPat, endWidget } from './core.js'
import { startEffects, burstConfetti } from './effects.js'
import { connect } from './socket.js'
import { hasServer } from './server.js'

const MIN = 10, MAX = 20, FEUD_AT = 8
const avatarColors = ['#e63946', '#1fa65a', '#d19a1a', '#2878b8', '#d05a8f', '#55a69a']
const GEN = { generic: true, caller: 'the player who answered', opponent: 'the opponent', target: null }
const groups = [{ title: 'Group games', games: GAMES.filter(g => !g.duel) }, { title: '1v1 duels', games: GAMES.filter(g => g.duel) }]

const screen = ref('splash')
const inGame = computed(() => ['stage', 'game', 'feud'].includes(screen.value))
const count = ref(Math.min(MAX, Math.max(MIN, store.get('ring-count') || 12)))
const names = reactive(store.get('ring-names') || [])
const colors = reactive(store.get('ring-colors') || [])
const feudOn = ref(store.get('ring-feud') === true), mic = ref(null)
watch(feudOn, v => store.set('ring-feud', v))
const voice = ref(voiceOn), voiceNote = ref(''), info = ref(null), feudPlayers = ref([])
watch(count, v => store.set('ring-count', v))
watch(names, v => store.set('ring-names', v))
watch(voice, v => { setVoiceOn(v); store.set('ring-voice', v) })

const colorOf = i => colors[i] || avatarColors[i % avatarColors.length]
const nextColor = i => { colors[i] = avatarColors[(avatarColors.indexOf(colorOf(i)) + 1) % avatarColors.length]; store.set('ring-colors', colors) }
const shuffleSeats = () => { names.splice(0, names.length, ...shuffle(Array.from({ length: count.value }, (_, i) => names[i] || ''))) }
const clearNames = () => { if (!names.some(n => n?.trim()) || confirm('Clear all player names?')) names.splice(0) }
function cleanNames() {
  const seen = new Set()
  return Array.from({ length: count.value }, (_, i) => {
    const base = (names[i] || '').trim() || `Player ${i + 1}`
    let n = base, k = 2
    while (seen.has(n.toLowerCase())) n = `${base} ${k++}`
    seen.add(n.toLowerCase())
    return n
  })
}

let players = [], round = 0, lastGame = null, caller = null, selected = new Set()
let glitched = false, outPending = false, feudDone = false, wakeLock = null
const alive = () => players.filter(p => p.alive)
const mark = (name, i) => /^Player \d+$/i.test(name) ? String(i + 1) : name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

// The phones need to know who is playing.
let host = null
hasServer.then(server => {
  if (server) host = connect(() => {}, () => { host.send({ type: 'host' }); if (players.length) host.send({ type: 'roster', names: players.map(p => p.name) }) })
})

// Make each name's announcement ahead of time, one by one, so calls play without a wait.
async function prepareNames() {
  if (!await hasServer) return
  for (const p of [...players]) {
    try { if (!(await fetch('/api/tts?text=' + encodeURIComponent(callLine(p.name)))).ok) return } catch { return }
  }
}
async function requestWakeLock() { try { wakeLock = await navigator.wakeLock?.request('screen') } catch {} }
function releaseWakeLock() { wakeLock?.release().catch(() => {}); wakeLock = null }

function start() {
  unlockAll(); requestWakeLock(); setTimeout(prepareNames)
  players = cleanNames().map((name, i) => ({ name, alive: true, out: null, color: colorOf(i) }))
  host?.send({ type: 'roster', names: players.map(p => p.name) })
  newGame()
}
function newGame() { players.forEach(p => { p.alive = true; p.out = null }); round = 0; lastGame = null; feudDone = false; startRound() }
const again = () => { A(); requestWakeLock(); newGame() }

function show(id) {
  screen.value = id
  $('#avatarHud').classList.toggle('hidden', !['stage', 'game'].includes(id))
  $('#hudRound').innerHTML = `Round <b>${round}</b>`
  $('#hudLeft').innerHTML = `<b>${alive().length}</b> left`
}
function renderAvatarHud() {
  $('#avatarHud').replaceChildren(...players.map((p, i) => {
    const s = document.createElement('span')
    s.className = 'avatar' + (p.alive ? '' : ' eliminated'); s.style.setProperty('--avatar', p.color); s.title = p.name; s.textContent = mark(p.name, i)
    return s
  }))
}
function layoutSeats() {
  const arena = $('#arena'), al = alive(), n = al.length, r = n > 17 ? 39 : n > 13 ? 41 : 43
  arena.querySelectorAll('.seat').forEach(s => s.remove())
  al.forEach((p, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n, s = document.createElement('div')
    s.className = 'seat'; s.dataset.name = p.name; s.title = p.name
    s.textContent = n > 13 ? mark(p.name, players.indexOf(p)) : p.name
    s.style.left = 50 + r * Math.cos(a) + '%'; s.style.top = 50 + r * Math.sin(a) + '%'; s.style.setProperty('--seat', p.color)
    arena.appendChild(s)
  })
}
function setPhone(state) {
  const ringing = state === 'ring'
  $('#stage').classList.toggle('calling', ringing); $('#phone').classList.toggle('ringing', ringing)
  $('#phIdle').classList.toggle('hidden', ringing); $('#phRing').classList.toggle('hidden', !ringing)
}
function renderOut() {
  $('#outList').replaceChildren(...players.filter(p => !p.alive).sort((x, y) => x.out - y.out).map(p => Object.assign(document.createElement('span'), { textContent: p.name })))
}

// After an elimination: winner, Family Feud (once, at 8 or fewer), or the next call.
function advance() {
  const n = alive().length
  if (n <= 1) return finish()
  if (feudOn.value && !feudDone && n <= FEUD_AT && n >= 4) {
    feudDone = true; main.clear(); stopRing(); endWidget()
    feudPlayers.value = alive().map(p => p.name)
    return show('feud')
  }
  startRound()
}
function startRound() {
  main.clear(); stopRing(); endWidget()
  $('#outReveal').classList.add('hidden'); round++; caller = null; glitched = false
  show('stage'); layoutSeats(); setPhone('idle'); $('#phone').classList.remove('glitch'); renderOut(); renderAvatarHud()
  $('#btnRingNow').disabled = false
  $('#stageMsg').innerHTML = round === 1 ? 'Sit in a circle around the laptop.<br><span class="mute small">It will ring in 5–10 seconds.</span>' : 'Back in the circle… <span class="mute">it could ring any second.</span>'
  main.later(ring, 5000 + Math.random() * 5000)
}

const scramble = s => s.split('').map(c => c !== ' ' && Math.random() < .35 ? pick('#$%&@!?*01▓░▒'.split('')) : c).join('')
const callLine = name => `Call for ${name}. Please answer the phone!`
function ring() {
  main.clear(); $('#btnRingNow').disabled = true; caller = pick(alive())
  // The Glitch: only with 7+ players left, a 1–2% chance per call.
  glitched = alive().length >= 7 && Math.random() < .01 + Math.random() * .01
  setPhone('ring'); $('#phone').classList.toggle('glitch', glitched)
  $('#callName').textContent = caller.name; $('#callAv').textContent = mark(caller.name, players.indexOf(caller))
  $('#stageMsg').innerHTML = `📞 ${b(caller.name)}, answer the call!`
  document.querySelectorAll('.seat').forEach(s => s.classList.toggle('called', s.dataset.name === caller.name))
  const name = caller.name
  if (glitched) main.every(() => { $('#callName').textContent = Math.random() < .6 ? scramble(name) : name }, 140)
  const D = 5 + Math.random() * 5
  startRing(D, glitched); vib(vibPat(D))
  const announce = () => speak(callLine(name))
  main.later(() => { announce(); main.every(announce, 9000) }, D * 1000 + 250)
}
const ringNow = () => { A(); ring() }
function answer() {
  if (!caller || !$('#phone').classList.contains('ringing')) return
  main.clear(); stopRing(); vib(0); stopVoice()
  if (glitched) return glitchOut()
  setPhone('idle'); sfx.beep(660, .1); startGame()
}
function glitchOut() {
  glitched = false; $('#phone').classList.remove('glitch'); setPhone('idle'); sfx.static()
  caller.alive = false; caller.out = round
  $('#glMsg').innerHTML = `${b(caller.name)} answered a glitched call and is <b>ELIMINATED</b>.`
  renderAvatarHud(); $('#glitchOv').classList.remove('hidden')
}
const closeGlitch = () => { $('#glitchOv').classList.add('hidden'); advance() }

function pickGame() {
  const n = alive().length, fits = g => n === 2 ? g.duel : n >= g.min
  let pool = GAMES.filter(g => fits(g) && g.id !== lastGame)
  if (!pool.length) pool = GAMES.filter(fits)
  if (n >= 6) {
    const group = pool.filter(g => !g.duel), duels = pool.filter(g => g.duel)
    if (group.length && duels.length) pool = Math.random() < .55 ? group : duels
  }
  return pick(pool)
}
function startGame() {
  const g = pickGame(); lastGame = g.id
  show('game'); $('#gKick').textContent = `Round ${round} · ${caller.name} answered the call`; $('#gBody').classList.add('hidden')
  const slot = $('#slot'); slot.classList.remove('hidden')
  let i = Math.floor(Math.random() * GAMES.length), k = 0
  const spin = () => {
    const r = GAMES[i++ % GAMES.length]; slot.textContent = `${r.icon} ${r.name}`; sfx.tick()
    if (++k < 16) main.later(spin, 60 + k * 14)
    else { slot.textContent = `${g.icon} ${g.name}`; sfx.go(); speak(g.name); main.later(() => openGame(g), 800) }
  }
  spin()
}
function openGame(g) {
  $('#slot').classList.add('hidden'); $('#gBody').classList.remove('hidden')
  $('#gIcon').textContent = g.icon; $('#gName').textContent = g.name; $('#gTag').textContent = g.tag
  const al = alive(), ci = al.indexOf(caller), others = al.filter(p => p !== caller)
  const ctx = {
    caller: caller.name, opponent: others.length ? pick(others).name : '',
    order: al.slice(ci).concat(al.slice(0, ci)).map(p => p.name), target: al.length >= 12 ? 3 : al.length >= 7 ? 2 : 1,
    mark: (n, on) => toggle(n, on), only: n => { selected = new Set([n]); renderPicker() }
  }
  $('#gRules').innerHTML = g.rules(ctx).map(r => `<li>${r}</li>`).join('')
  selected = new Set(); renderPicker(); endWidget(); mic.value?.reset()
  const widget = $('#gWidget'); widget.innerHTML = ''; g.play(widget, ctx)
}
function renderPicker() {
  const al = alive()
  $('#picker').replaceChildren(...al.map(p => {
    const c = document.createElement('button')
    c.className = 'chip' + (selected.has(p.name) ? ' sel' : ''); c.textContent = p.name; c.onclick = () => toggle(p.name)
    return c
  }))
  const k = selected.size, all = k >= al.length, btn = $('#btnConfirm')
  $('#pickWarn').classList.toggle('hidden', !all); btn.disabled = all
  btn.textContent = k ? `Eliminate ${k} player${k > 1 ? 's' : ''} → wait for the next ring` : 'Nobody is out → wait for the next ring'
}
function toggle(n, on = !selected.has(n)) { on ? selected.add(n) : selected.delete(n); renderPicker() }
const pickAll = () => { selected = new Set(alive().map(p => p.name)); renderPicker() }
const pickNone = () => { selected = new Set(); renderPicker() }

function confirmOut() {
  endWidget(); mic.value?.reset()
  const out = [...selected]
  players.filter(p => out.includes(p.name)).forEach(p => { p.alive = false; p.out = round })
  if (!out.length) return startRound()
  outPending = true
  $('#outNames').textContent = out.join(' · '); $('#outReveal').classList.remove('hidden'); sfx.elim(); speak(`${out.join(', ')}, you are out!`)
  main.later(continueAfterOut, 3500)
}
function continueAfterOut() {
  if (!outPending) return
  outPending = false; main.clear(); $('#outReveal').classList.add('hidden'); renderAvatarHud(); advance()
}
function finish() {
  releaseWakeLock(); stopRing(); burstConfetti(); main.clear(); endWidget()
  const w = alive()[0]; show('win')
  $('#winName').textContent = w ? w.name : '—'
  $('#winStats').textContent = `Survived ${round} round${round > 1 ? 's' : ''} against ${players.length - 1} other players.`
  sfx.win(); if (w) speak(`The winner is ${w.name}!`)
}
function quit() {
  if (!confirm('Quit this game?')) return
  releaseWakeLock(); $('#glitchOv').classList.add('hidden'); $('#outReveal').classList.add('hidden'); stopRing(); main.clear(); endWidget(); outPending = false
  host?.send({ type: 'end' }); show('setup')
}
function testVoice() {
  unlockAll(); voiceNote.value = 'Testing…'
  speak('Merry Christmas! The announcer voice is working.', {
    force: true,
    start: v => { voiceNote.value = `✅ Voice started (${v?.name || 'browser voice'}).` },
    err: e => { voiceNote.value = `❌ Voice error: ${e}` }
  })
}

const canFullscreen = !!document.fullscreenEnabled
const goFullscreen = () => document.documentElement.requestFullscreen?.().catch(() => {})
const fullscreen = () => document.fullscreenElement ? document.exitFullscreen() : goFullscreen()
function play() { unlockAll(); goFullscreen(); screen.value = 'setup' }

const snow = ref(null), lights = ref(null)
onMounted(async () => {
  startEffects(snow.value, lights.value)
  document.addEventListener('pointerdown', e => { const bt = e.target.closest('button'); if (bt && !bt.disabled) tone(1320, .025, 'sine', .035) }, { passive: true })
  info.value = await hasServer
})
</script>

<template>
<canvas ref="snow" id="snow" aria-hidden="true"></canvas>
<div ref="lights" id="lights" class="lights" aria-hidden="true"></div>
<div id="caption" class="caption" aria-live="polite"></div>
<header v-show="screen !== 'splash'" class="top">
  <div class="logo"><span class="logo-o"></span><h1>The Ring</h1></div>
  <div class="hud"><div v-show="inGame" id="hud" class="hud"><span id="hudRound"></span><span id="hudLeft"></span><button id="btnQuit" @click="quit" class="ghost">Quit</button></div><button v-if="canFullscreen" class="ghost icon-btn" aria-label="Full screen" @click="fullscreen">⛶</button></div>
</header>
<div id="avatarHud" class="avatar-hud hidden" role="group" aria-label="Players remaining"></div>
<section v-show="screen==='splash'" id="splash" class="wrap splash-screen">
  <div class="splash-mark" aria-hidden="true"><span class="logo-o"></span></div>
  <p class="kicker">🎄 Christmas party game</p>
  <h2>The Ring</h2>
  <p class="splash-sub">One laptop. One circle. Who gets the call?</p>
  <button id="btnPlay" @click="play" class="btn-main splash-play">PLAY</button>
</section>
<section v-show="screen==='setup'" id="setup" class="wrap">
  <div class="hero">
    <p class="kicker">🎄 Christmas party game · 10–20 players</p>
    <h2>Who's getting the call? 🎅</h2>
    <p class="mute">Put the laptop in the middle of the room. Everyone sits in a circle around it. When it rings, the named player must grab it and answer — and the call decides which elimination game you all play next.</p>
  </div>
  <div class="card">
    <div class="count-row">
      <label for="count">Number of players</label>
      <div class="stepper"><button id="minus" aria-label="Fewer players" :disabled="count<=MIN" @click="count--">−</button><output id="count">{{ count }}</output><button id="plus" aria-label="More players" :disabled="count>=MAX" @click="count++">+</button></div>
    </div>
    <p class="mute small" style="margin:0">Type names in seating order, going clockwise around the circle. Empty boxes become “Player 1”, “Player 2”…</p>
    <div class="voice-row"><label class="tgl"><input id="voiceOn" v-model="voice" type="checkbox"> <span>🔊 Announcer voice</span></label><button id="btnTestVoice" class="ghost tiny" @click="testVoice">Test sound &amp; voice</button></div>
    <p v-if="voiceNote" class="mute small" style="margin:0 0 6px">{{ voiceNote }}</p>
    <label class="tgl voice-row"><input v-model="feudOn" type="checkbox"> <span>Family Feud round at 8 players (optional)</span></label>
    <div id="names" class="names">
      <div v-for="(_, i) in count" :key="i" class="name-field">
        <button class="avatar-chip" type="button" :style="{ '--avatar': colorOf(i) }" :aria-label="`Change Player ${i + 1} avatar color`" @click="nextColor(i)"></button>
        <label class="player-number" :for="`player-name-${i}`">{{ i + 1 }}</label>
        <input :id="`player-name-${i}`" v-model="names[i]" maxlength="18" :placeholder="`Player ${i + 1}`" autocomplete="off">
      </div>
    </div>
    <div class="setup-actions"><button id="btnShuffle" @click="shuffleSeats" class="ghost">Shuffle seats</button><button id="btnClear" @click="clearNames" class="ghost">Clear names</button><button id="btnStart" @click="start" class="btn-main">Start the game</button></div>
  </div>
  <div v-if="info && feudOn" class="card join-box">
    <b>📱 Phone buzzers</b>
    <p class="mute small">Join the same Wi-Fi as this laptop, then scan. Needed for the Family Feud at 8 players.</p>
    <img :src="info.qr" alt="QR code to join" class="qr">
    <p class="small">{{ info.url }}</p>
  </div>
  <details class="card howto">
    <summary>How to play &amp; the games</summary>
    <h3 class="howh">How to play</h3>
    <ol>
      <li>Press <b>Start</b>, put the laptop in the middle, and sit in a circle.</li>
      <li>Wait. Somewhere between 5 and 10 seconds later the phone rings (an iPhone-style marimba ringtone for 5–10 seconds) and shows a player's name. If nobody answers, the announcer voice keeps calling the name.</li>
      <li>That player answers by tapping the phone. The phone then picks a game and shows its conditions.</li>
      <li>Play it. Tap the players who are out, then confirm. The phone goes quiet until the next ring.</li>
      <li>If you switch it on, when <b>8 players</b> are left, two teams play a 3-round <b>Family Feud</b>. The team that loses a round takes a sip.</li>
      <li>Last player standing wins. With two left, it's always a head-to-head duel.</li>
    </ol>
    <p><b style="color:#38f9ff">📵 The Glitch:</b> while <b>7 or more players</b> are left, every call has a rare 1–2% chance of being glitched (it switches off once 6 remain). The phone still rings, but the screen flickers, the name scrambles and the ring sounds wrong. Whoever answers a glitched call is eliminated on the spot. The called player must still answer: refusing isn't allowed.</p>
    <h3 class="howh">Games &amp; their rules</h3>
    <div id="gameList">
      <template v-for="group in groups" :key="group.title">
        <h4>{{ group.title }} ({{ group.games.length }})</h4>
        <details v-for="g in group.games" :key="g.id" class="gitem">
          <summary><span class="gi">{{ g.icon }}</span><span class="gt"><b>{{ g.name }}</b><small>{{ g.tag }}</small></span><em :class="['badge', { duel: g.duel }]">{{ g.type }}</em></summary>
          <ol><li v-for="(r, i) in g.rules(GEN)" :key="i" v-html="r"></li></ol>
        </details>
      </template>
    </div>
  </details>
</section>
<section v-show="screen==='stage'" id="stage" class="wrap">
  <p id="stageMsg" class="stage-msg"></p>
  <div class="arena" id="arena">
    <div class="phone" id="phone" @click="answer">
      <div class="screen">
        <div id="phIdle"><div class="idle-tree">🎄</div><p>Waiting for<br>a call…</p></div>
        <div id="phRing" class="hidden">
          <div class="ip-top"><div class="ip-av" id="callAv"></div><span class="ip-sub">The Ring</span><b id="callName" class="call-name"></b><span class="ip-mob">mobile</span></div>
          <div class="ip-btns"><div class="ip-b"><button id="btnAnswer" class="ip-acc" aria-label="Accept the call">📞</button><small>Accept</small></div></div>
        </div>
      </div>
    </div>
  </div>
  <div class="stage-tools"><button id="btnRingNow" @click="ringNow" class="ghost">Ring now</button></div>
  <div id="outList" class="out-list"></div>
</section>
<section v-show="screen==='game'" id="game" class="wrap">
  <div class="card game-card">
    <p class="kicker" id="gKick"></p>
    <div id="slot" class="slot"></div>
    <div id="gBody" class="hidden">
      <div class="g-grid">
      <div class="g-info">
      <div class="g-head"><span id="gIcon" class="g-icon"></span><div><h2 id="gName"></h2><p id="gTag" class="mute"></p></div></div>
      <h3>Conditions</h3>
      <ol id="gRules" class="rules-list"></ol>
      </div>
      <div class="g-play">
      <div id="gWidget" class="widget"></div>
      <VoiceAnswer ref="mic" />
      </div>
      <div class="g-out">
      <h3>Who's out?</h3>
      <p class="mute small" style="margin:0">Tap every player who is eliminated, then confirm. <button id="pickAll" @click="pickAll" class="ghost tiny">Select all</button> <button id="pickNone" @click="pickNone" class="ghost tiny">Clear</button></p>
      <div id="picker" class="picker"></div>
      <p id="pickWarn" class="warn small hidden">At least one player has to stay in — play it again instead.</p>
      <button id="btnConfirm" @click="confirmOut" class="btn-main wide"></button>
      </div>
      </div>
    </div>
  </div>
</section>
<FeudRound v-if="screen==='feud'" :players="feudPlayers" :info="info" @done="startRound" />
<section v-show="screen==='win'" id="win" class="wrap">
  <div class="card win">
    <div class="trophy">🏆</div>
    <p class="kicker">Last one standing</p>
    <h2 id="winName"></h2>
    <p id="winStats" class="mute"></p>
    <div class="row"><button id="btnAgain" @click="again" class="btn-main">Play again, same players</button><button id="btnNew" @click="screen='setup'" class="ghost">New players</button></div>
  </div>
</section>
<div id="glitchOv" class="glitch-ov hidden" role="dialog" aria-live="assertive">
  <div class="glitch-box">
    <p class="kicker" style="color:#38f9ff">Signal lost</p>
    <h2 class="gl-title">THE GLITCH</h2>
    <p id="glMsg"></p>
    <p class="mute small">There was no game this time. Glitched calls are rare, so you can't see them coming.</p>
    <div class="row"><button id="btnGlCont" @click="closeGlitch" class="btn-main">Continue</button></div>
  </div>
</div>
<div id="outReveal" class="out-reveal hidden" role="dialog" aria-modal="true" aria-live="assertive" aria-labelledby="outTitle">
  <div class="out-content"><span class="out-mark" aria-hidden="true">✕</span><p class="kicker">The circle gets smaller</p><h2 id="outTitle">OUT!</h2><p id="outNames" class="out-name"></p><button id="btnOutContinue" @click="continueAfterOut" class="btn-main">Continue</button></div>
</div>
</template>
