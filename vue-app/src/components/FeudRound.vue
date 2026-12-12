<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { connect } from '../socket.js'
import { localFeud } from '../localFeud.js'
import { hasServer } from '../server.js'
import { sfx, speak, stopVoice } from '../core.js'
import { flash } from '../games.js'

const props = defineProps({ players: Array, info: Object })
const emit = defineEmits(['done'])

const state = ref({ joined: [], feud: null })
const heard = ref(''), listening = ref(false), noMatch = ref(false), micNote = ref('')
const feud = computed(() => state.value.feud)
const rows = computed(() => Math.ceil((feud.value?.board.length || 0) / 2))
const strikePop = ref(0)
const answering = computed(() => ['answer', 'play', 'steal'].includes(feud.value?.phase))

let started = false, socket = null, gone = false
function receive(m) {
  if (m.type === 'nomatch') { noMatch.value = true; sfx.tick(); return }
  state.value = m
}
hasServer.then(server => {
  if (gone) return
  if (!server) { socket = localFeud(receive); socket.send({ type: 'start', names: props.players }); return }
  socket = connect(receive, () => {
    socket.send({ type: 'host' })
    if (!started) { started = true; socket.send({ type: 'start', names: props.players }) }
  })
})

watch(() => feud.value?.message, msg => {
  if (!msg) return
  heard.value = ''; noMatch.value = false; stopMic()
  speak(feud.value.phase === 'faceoff' ? `${feud.value.question} ${msg}` : msg)
})
watch(() => feud.value?.strikes, (n, old) => { if (n > (old || 0)) { sfx.buzz(); flash('#e00024'); strikePop.value++ } })
watch(() => feud.value?.board.filter(a => a.shown).length, (n, old) => { if (n > (old || 0)) sfx.win() })

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let mic = null
function stopMic() { if (mic) { mic.onresult = mic.onerror = mic.onend = null; mic.abort(); mic = null } listening.value = false }
function listen() {
  if (!Recognition) { micNote.value = 'This browser has no speech recognition. Use Chrome or Edge, or type the answer.'; return }
  stopVoice(); stopMic(); noMatch.value = false; micNote.value = ''
  mic = new Recognition()
  mic.lang = 'en-US'; mic.interimResults = true; mic.maxAlternatives = 1
  mic.onresult = e => {
    heard.value = [...e.results].map(r => r[0].transcript).join(' ')
    if (e.results[e.results.length - 1].isFinal) submit()
  }
  mic.onerror = e => { micNote.value = `Microphone problem: ${e.error}. You can type the answer instead.` }
  mic.onend = () => { listening.value = false }
  mic.start(); listening.value = true
}
function submit() { if (heard.value.trim()) socket.send({ type: 'say', text: heard.value }) }
function finish() { socket.send({ type: 'end' }); stopVoice(); emit('done') }
onBeforeUnmount(() => { gone = true; stopMic(); socket?.close() })
</script>

<template>
  <section class="wrap feud">
    <div v-if="feud" class="card feud-card">
      <h2 class="feud-title">Christmas Family Feud<small v-if="feud.round"> · Round {{ feud.round }}</small></h2>
      <div v-if="strikePop && feud.strikes" :key="strikePop" class="strike-pop" aria-hidden="true"><span v-for="n in feud.strikes" :key="n">✕</span></div>
      <div class="feud-teams">
        <div v-for="(t, i) in feud.teams" :key="t.name" :class="['feud-team', { on: feud.winner === i }]">
          <b>{{ t.name }}</b><span class="feud-score">{{ t.score }}</span><small>{{ t.players.join(', ') }}</small>
        </div>
      </div>

      <template v-if="feud.phase === 'teams'">
        <p v-if="!info" class="center">No phone buzzers on this website. Press the name of whoever buzzes first.</p>
        <p v-if="info" class="center">Players: scan to use your phone as a buzzer (same Wi-Fi as this laptop).</p>
        <img v-if="info" :src="info.qr" alt="QR code to join" class="qr">
        <p v-if="info" class="center small">{{ info.url }}</p>
        <p v-if="info" class="center mute">{{ state.joined.length }} / {{ players.length }} phones joined</p>
        <button class="btn-main wide" @click="socket.send({ type: 'next' })">Start round 1</button>
      </template>

      <template v-else>
        <div :class="['feud-layout', { playing: feud.phase === 'faceoff' || answering }]">
        <div>
        <p class="qtext">{{ feud.question }}</p>
        <p class="center">{{ feud.message }}</p>
        <ol class="board" :style="{ '--rows': rows }">
          <li v-for="(a, i) in feud.board" :key="i" :class="{ shown: a.shown }">
            <template v-if="a.shown"><span>{{ a.text }}</span><b>{{ a.points }}</b></template>
            <span v-else class="num">{{ i + 1 }}</span>
          </li>
        </ol>
        <p class="center">Bank: <b>{{ feud.bank }}</b> <span class="strikes">{{ '✕'.repeat(feud.strikes) }}</span></p>
        </div>
        <div>

        <div v-if="feud.phase === 'faceoff'" class="row">
          <button v-for="n in feud.faceoff" :key="n" class="ghost" @click="socket.send({ type: 'hostBuzz', name: n })">{{ n }} buzzed</button>
        </div>

        <div v-if="answering" class="mic">
          <button class="btn-go wide" @click="listen">{{ listening ? '🎙️ Listening…' : `🎤 Hear ${feud.current}` }}</button>
          <form class="row" @submit.prevent="submit">
            <input v-model="heard" placeholder="Heard answer (or type it)" aria-label="Answer">
            <button>Check</button>
          </form>
          <p v-if="noMatch" class="warn center">No match on the board.</p>
          <p v-if="micNote" class="warn small">{{ micNote }}</p>
          <button class="btn-main wide" @click="socket.send({ type: 'strike' })">✕ Wrong answer</button>
          <details>
            <summary class="small mute">Host override (the microphone misheard)</summary>
            <div class="picker">
              <template v-for="(a, i) in feud.board" :key="i">
                <button v-if="!a.shown" class="chip" @click="socket.send({ type: 'award', index: i })">{{ a.hint }}</button>
              </template>
            </div>
          </details>
        </div>

        <button v-if="feud.phase === 'roundEnd'" class="btn-main wide" @click="socket.send({ type: 'next' })">{{ feud.round >= feud.rounds ? 'Tie-breaker round' : 'Next round' }}</button>
        <button v-if="feud.phase === 'over'" class="btn-main wide" @click="finish">Back to the elimination game</button>
        </div>
        </div>
      </template>
      <button v-if="feud.phase !== 'over'" class="ghost tiny" @click="finish">Skip the Feud</button>
    </div>
    <p v-else class="center">Connecting to the game server…</p>
  </section>
</template>
