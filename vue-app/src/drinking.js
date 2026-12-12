// Drinking games. A "sip" can always be water. Each one draws inside the game panel.
import { esc, b, pick, shuffle, sfx, speak, vib, wscope } from './core.js'

// Draws a screen and connects its buttons (in order) to the given actions.
function screen(w, html, buttons = []) {
  w.innerHTML = html + `<div class="row">${buttons.map(([label, , cls]) => `<button class="${cls || 'btn-go'}">${label}</button>`).join('')}</div>`
  const row = w.lastElementChild
  buttons.forEach(([, action], i) => { row.children[i].onclick = action })
}
// Buttons for choosing a player.
function choose(w, title, names, done) {
  screen(w, `<p class="center">${title}</p>`, names.map(n => [esc(n), () => done(n), 'chip']))
}
const big = (text, cls = 'txt') => `<div class="big ${cls} pop">${text}</div>`
// Prompts in random order, never repeating until all are used.
function deck(items) {
  let pile = []
  return () => { if (!pile.length) pile = shuffle(items.slice()); return pile.pop() }
}

const NEVER = ['regifted a Christmas present', 'pretended to be asleep to skip Simbang Gabi', 'hidden from an inaanak', 'sent a text to the wrong person', 'cried during a Christmas movie', 'taken food home before the party ended', 'forgotten a friend’s name while talking to them', 'stalked an ex online this month', 'lied about liking a gift', 'sung karaoke completely sober', 'fallen asleep at a party', 'eaten food that fell on the floor']
const LIKELY = ['fall asleep before midnight', 'sing until the neighbours complain', 'forget to buy a gift', 'cry after two drinks', 'take home the most leftovers', 'text an ex tonight', 'become rich and forget us', 'arrive late to their own wedding', 'survive a zombie attack', 'start dancing on a chair']
const RATHER = [['Only eat lechon all December', 'Never eat lechon again'], ['Sing for every guest', 'Dance for every guest'], ['Give away your phone for a week', 'Give up rice for a month'], ['Have Christmas with your ex', 'Spend Christmas alone'], ['Always whisper', 'Always shout'], ['Get socks every Christmas', 'Never get a gift again'], ['Be Santa for a day', 'Be an elf for a year'], ['Read your last chat aloud', 'Show your last ten photos']]
const CARDS = [['A', 'Waterfall of one sip: you sip first, then each person to your left, one after another.'], ['2', 'You: choose someone to take a sip.'], ['3', 'Me: you take a sip.'], ['4', 'Floor: last to touch the floor sips.'], ['5', 'Everyone wearing red takes a sip.'], ['6', 'Toast: everyone raises a glass and sips together.'], ['7', 'Heaven: last to raise a hand sips.'], ['8', 'Mate: pick a partner. They sip whenever you sip, until the next 8.'], ['9', 'Rhyme: say a word, go around rhyming. First to fail sips.'], ['10', 'Category: name Christmas things in turn. First to fail sips.'], ['J', 'Make a rule. Anyone who breaks it sips.'], ['Q', 'Question master: whoever answers your questions sips.'], ['K', 'King: give a toast. Everyone sips.']]
const RHYMES = ['Tree', 'Light', 'Snow', 'Bell', 'Cheer', 'Ham', 'Sing', 'Star', 'Gift', 'Beer']
const SECRETS = ['Lechon', 'Parol', 'Karaoke', 'Santa Claus', 'Simbang Gabi', 'Fruit salad', 'Christmas tree', 'Snowman', 'Monito-Monita', 'Bibingka', 'Reindeer', 'Fireworks']

// The caller gets a random partner, against two other random players.
function makeTeams(c) {
  const [mate, x, y] = shuffle(c.order.filter(n => n !== c.caller))
  const teams = [[c.caller, mate], [x, y]]
  speak(`${c.caller} and ${mate}, against ${x} and ${y}.`)
  return teams
}
const teamName = t => t.map(esc).join(' & ')
const versus = teams => `<div class="vs"><span>${teamName(teams[0])}</span><em>vs</em><span>${teamName(teams[1])}</span></div>`
// Marks the loser (one player or a whole team) as out and offers a rematch.
function lose(w, c, players, again, detail = '') {
  const [first, ...rest] = [].concat(players)
  c.only(first); rest.forEach(n => c.mark(n, true))
  wscope.clear(); sfx.win()
  const who = [first, ...rest].join(' and ')
  speak(`${who}, drink up!`)
  screen(w, `${big(`${esc(who)} ${rest.length ? 'drink' : 'drinks'} 🍺`)}${detail}`, [['Play again', again, 'ghost']])
}
const TWISTERS = ['Santa’s short suit shrank', 'Red lorry, yellow lorry', 'Six slick sleighs slid south', 'Toy boat, toy boat, toy boat', 'She sells seashells by the seashore', 'Chris crisps crispy Christmas crackers']
const MATCH = ['a Christmas food', 'a colour', 'a fruit', 'something in a sleigh', 'a drink', 'a Christmas song', 'an animal', 'a gift for Mum', 'a number from 1 to 10', 'something cold']
const TABOO = ['Mistletoe', 'Chimney', 'Reindeer', 'Lechon', 'Gift wrap', 'Candy cane', 'Snowman', 'Carolers', 'Fireworks', 'Christmas bonus', 'Stocking', 'Parol', 'Elf', 'Ham', 'Godchild', 'Videoke']
const VOLLEY = ['Christmas foods', 'beer or drink brands', 'things that are red', 'animals', 'things at a party', 'countries', 'fruits', 'movie titles']

// Keyboard buttons, so two players can compete on a laptop. Stops when the screen changes.
function keys(marker, actions) {
  const press = e => {
    if (!marker.isConnected || !marker.offsetParent) return removeEventListener('keydown', press)
    const action = !e.repeat && actions[e.key.toLowerCase()]
    if (action) action()
  }
  addEventListener('keydown', press)
}

export const DRINKING = [
  { id: 'never', name: 'Never Have I Ever', icon: '🙈', type: 'Drinking', tag: 'Done it? Drink up.', min: 3,
    rules: c => ['The announcer reads a “Never have I ever…” line.', 'Everyone who <b>has</b> done it takes a sip. Water counts.', `After a few lines, ${b(c.caller)} presses the button below. Nobody is out unless the group says so.`],
    play(w) {
      const next = deck(NEVER)
      const show = () => { const t = `Never have I ever ${next()}.`; speak(t); screen(w, big(esc(t)), [['Next one', show]]) }
      show()
    } },
  { id: 'likely', name: 'Most Likely To', icon: '👉', type: 'Drinking', tag: 'Point on three.', min: 3,
    rules: () => ['The announcer asks who is most likely to do something.', 'Count 3, 2, 1 and everyone <b>points</b> at one person.', 'The person with the most fingers takes <b>two sips</b>.'],
    play(w) {
      const next = deck(LIKELY)
      const show = () => { const t = `Who is most likely to ${next()}?`; speak(t); screen(w, big(esc(t)), [['Next question', show]]) }
      show()
    } },
  { id: 'rather', name: 'Would You Rather', icon: '🤔', type: 'Drinking', tag: 'The smaller side sips.', min: 3,
    rules: () => ['Listen to both choices.', 'On three, raise your <b>left</b> hand for the first or your <b>right</b> for the second.', 'The side with <b>fewer</b> hands takes a sip.'],
    play(w) {
      const next = deck(RATHER)
      const show = () => { const [a, z] = next(); speak(`Would you rather ${a}, or ${z}?`); screen(w, `${big(`✋ ${esc(a)}`)}<p class="center">or</p>${big(`🤚 ${esc(z)}`)}`, [['Next pair', show]]) }
      show()
    } },
  { id: 'secretnumber', name: 'The Unlucky Number', icon: '🔢', type: 'Drinking', tag: '1 to 100. Don’t hit it.', min: 3,
    rules: () => ['The game picks a secret number from 1 to 100.', 'Take turns guessing. The range gets smaller every time.', 'Whoever guesses the number takes <b>three sips</b> and is <b>OUT</b>.'],
    play(w, c) {
      let secret, low, high, turn
      const reset = () => { secret = 1 + Math.floor(Math.random() * 100); low = 1; high = 100; turn = 0; ask() }
      function ask() {
        const name = c.order[turn % c.order.length]
        screen(w, `${big(`${low} – ${high}`, '')}<p class="center">${b(name)}, your guess?</p><p class="center"><input type="number" class="guess" min="${low}" max="${high}" inputmode="numeric" aria-label="Your guess"></p>`, [['Guess', () => {
          const n = Number(w.querySelector('.guess').value)
          if (!Number.isInteger(n) || n < low || n > high) { sfx.buzz(); return }
          if (n === secret) { sfx.boom(); c.only(name); speak(`${name} found the unlucky number. Drink up!`); return screen(w, big(`💥 ${n}! ${esc(name)} drinks`), [['New number', reset, 'ghost']]) }
          if (n < secret) low = n + 1; else high = n - 1
          sfx.beep(700, .1); turn++; ask()
        }]])
      }
      reset()
    } },
  { id: 'kings', name: 'Christmas King’s Cards', icon: '🃏', type: 'Drinking', tag: 'Draw a card, obey the card.', min: 3,
    rules: c => [`${b(c.caller)} draws first, then go left.`, 'Do what the card says. Sips only, no chugging.', 'Play about one round of the circle, then continue the game.'],
    play(w, c) {
      const next = deck(CARDS)
      let turn = 0
      const draw = () => {
        const [rank, rule] = next(), name = c.order[turn++ % c.order.length]
        sfx.tick(); speak(rule)
        screen(w, `<p class="center">${b(name)} drew</p>${big(esc(rank), '')}<p class="qtext">${esc(rule)}</p>`, [['Next card', draw]])
      }
      screen(w, big('🃏'), [['Draw a card', draw]])
    } },
  { id: 'twotruths', name: 'Two Truths and a Lie', icon: '🤥', type: 'Drinking', tag: 'Spot the lie or sip.', min: 3,
    rules: c => [`${b(c.caller)} says three things about themselves: two true, one false.`, 'On three, everyone holds up 1, 2 or 3 fingers for the lie.', `Guess wrong and you sip. If <b>everyone</b> guesses right, ${b(c.caller)} drinks two.`],
    play(w, c) {
      const tell = () => screen(w, `${big('1 · 2 · 3')}<p class="center">${b(c.caller)}, tell your three. Then reveal the lie.</p>`, [1, 2, 3].map(n => [`Lie was #${n}`, () => { sfx.win(); speak(`The lie was number ${n}. Wrong guessers, drink!`); screen(w, big(`#${n} was the lie 🍺`), [['Again', tell, 'ghost']]) }]))
      tell()
    } },
  { id: 'impostor', name: 'Santa Impostor', icon: '🎅', type: 'Drinking', tag: 'One of you doesn’t know the word.', min: 4,
    rules: () => ['Each player secretly looks at the screen. All see the same word except the <b>impostor</b>.', 'Go around: everyone says <b>one clue</b> about the word.', 'Vote. Catch the impostor and they are <b>OUT</b>. Vote wrong and everyone else sips.'],
    play(w, c) {
      let word, fake, i
      const start = () => { word = pick(SECRETS); fake = pick(c.order); i = 0; pass() }
      const pass = () => screen(w, `${big('🤫')}<p class="center">Give it to ${b(c.order[i])}. No peeking!</p>`, [['Show my word', look]])
      const look = () => screen(w, big(c.order[i] === fake ? 'You are the IMPOSTOR 🎅' : esc(word)), [['Hide', () => (++i < c.order.length ? pass() : clues())]])
      const clues = () => screen(w, `${big('🗣️')}<p class="center">One clue each, starting with ${b(c.order[0])}. Then point at the impostor.</p>`, [['We are ready to vote', vote]])
      const vote = () => choose(w, 'Who did the group pick?', c.order, n => {
        const caught = n === fake
        if (caught) { c.only(n); sfx.win() } else sfx.buzz()
        const result = caught ? `Caught! ${n} was the impostor and is out.` : `Wrong! ${fake} was the impostor. Everyone else drinks.`
        speak(result); screen(w, `${big(esc(result))}<p class="center">The word was <b>${esc(word)}</b>.</p>`, [['Play again', start, 'ghost']])
      })
      start()
    } },
  { id: 'rhyme', name: 'Rhyme or Drink', icon: '🎤', type: 'Drinking', tag: 'Five seconds to rhyme.', min: 3,
    rules: () => ['The game gives a word. Go around rhyming with it.', 'You have <b>5 seconds</b>. No repeats.', 'Too slow or repeated? <b>Two sips</b> and you are <b>OUT</b>.'],
    play(w, c) {
      const next = deck(RHYMES)
      let turn = 0, word
      const fail = name => { wscope.clear(); sfx.buzz(); c.only(name); speak(`${name}, drink!`); screen(w, big(`${esc(name)} drinks 🍺`), [['New word', start, 'ghost']]) }
      function go() {
        wscope.clear()
        const name = c.order[turn % c.order.length]
        let left = 5
        screen(w, `<p class="cat">Rhymes with “${esc(word)}”</p>${big('5', '')}<p class="center">${b(name)}</p>`, [['Rhymed!', () => { sfx.beep(990, .06); turn++; go() }], ['Failed', () => fail(name), 'btn-main']])
        wscope.every(() => { left--; if (left <= 0) return fail(name); w.querySelector('.big').textContent = left; sfx.tick() }, 1000)
      }
      function start() { word = next(); speak(`Rhyme with ${word}`); screen(w, big(esc(word)), [['Start', go]]) }
      start()
    } },
  { id: 'tenseconds', name: 'Ten Second Toast', icon: '⏱️', type: '1v1 · Drinking', tag: 'Stop the clock at exactly 10.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} goes against ${b(c.opponent)}.`, 'Press start, count in your head, press stop at <b>10 seconds</b>. The clock is hidden.', 'Furthest from 10 sips and is <b>OUT</b>.'],
    play(w, c) {
      const names = [c.caller, c.opponent]
      let times = []
      const ready = () => screen(w, `${big('⏱️')}<p class="center">${b(names[times.length])}, are you ready?</p>`, [['Start', () => {
        const from = Date.now()
        screen(w, `${big('??.?', '')}<p class="center">${b(names[times.length])} is counting…</p>`, [['STOP', () => { times.push((Date.now() - from) / 1000); sfx.go(); times.length < 2 ? ready() : result() }, 'btn-main']])
      }]])
      function result() {
        const off = times.map(t => Math.abs(t - 10))
        const list = names.map((n, i) => `<p class="center">${b(n)}: ${times[i].toFixed(2)}s</p>`).join('')
        if (off[0] === off[1]) return screen(w, big('A tie!') + list, [['Again', restart]])
        const loser = names[off[0] > off[1] ? 0 : 1]
        c.only(loser); sfx.win(); speak(`${loser}, drink up!`)
        screen(w, big(`${esc(loser)} drinks 🍺`) + list, [['Again', restart, 'ghost']])
      }
      const restart = () => { times = []; ready() }
      ready()
    } },
  /* ===== 1v1 ===== */
  { id: 'highlow', name: 'Higher or Lower Duel', icon: '🎴', type: '1v1 · Drinking', tag: 'Call the next card.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} against ${b(c.opponent)}, taking turns.`, 'Say if the next card is higher or lower. Aces are high.', 'The first wrong call drinks and is <b>OUT</b>.'],
    play(w, c) {
      const names = [c.caller, c.opponent], face = v => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[v] || v)
      let card, turn
      const draw = () => { let v; do { v = 2 + Math.floor(Math.random() * 13) } while (v === card); return v }
      function ask() {
        const name = names[turn % 2]
        const guess = higher => { const next = draw(), right = next > card === higher; card = next; if (!right) return lose(w, c, name, start, `<p class="center">The card was ${face(next)}.</p>`); sfx.beep(990, .1); turn++; ask() }
        screen(w, `${big(face(card), '')}<p class="center">${b(name)}, higher or lower?</p>`, [['⬆ Higher', () => guess(true)], ['⬇ Lower', () => guess(false), 'btn-main']])
      }
      function start() { turn = 0; card = undefined; card = draw(); ask() }
      start()
    } },
  { id: 'lastcup', name: 'The Last Cup', icon: '🍺', type: '1v1 · Drinking', tag: 'Don’t take the last one.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} against ${b(c.opponent)}. There are 15 cups on the screen.`, 'Take turns removing 1, 2 or 3 cups.', 'Whoever takes the <b>last cup</b> drinks and is <b>OUT</b>.'],
    play(w, c) {
      const names = [c.caller, c.opponent]
      let cups, turn
      function ask() {
        const name = names[turn % 2]
        screen(w, `<p class="center" style="font-size:2rem">${'🍺'.repeat(cups)}</p><p class="center">${b(name)}, how many do you take? (${cups} left)</p>`, [1, 2, 3].filter(n => n <= cups).map(n => [`Take ${n}`, () => { cups -= n; sfx.tick(); if (!cups) return lose(w, c, name, start); turn++; ask() }]))
      }
      function start() { cups = 15; turn = 0; ask() }
      start()
    } },
  { id: 'dice', name: 'Dice Showdown', icon: '🎲', type: '1v1 · Drinking', tag: 'Low roll loses.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} against ${b(c.opponent)}.`, 'Each rolls two dice. Higher total wins the round.', 'First to two rounds wins. The loser drinks and is <b>OUT</b>.'],
    play(w, c) {
      const names = [c.caller, c.opponent], die = () => 1 + Math.floor(Math.random() * 6), faces = '⚀⚁⚂⚃⚄⚅'
      let score, rolls
      function ask(note = '') {
        const i = rolls.length
        screen(w, `<p class="center score">${b(names[0])} ${score[0]} : ${score[1]} ${b(names[1])}</p>${note}${big('🎲', '')}`, [[`${esc(names[i])}, roll`, () => {
          const d = [die(), die()]; rolls.push(d); sfx.go()
          const shown = `<p class="center">${b(names[i])} rolled <span style="font-size:3rem">${d.map(v => faces[v - 1]).join('')}</span> = ${d[0] + d[1]}</p>`
          if (rolls.length < 2) return ask(shown)
          const [x, y] = rolls.map(r => r[0] + r[1]); rolls = []
          if (x !== y) score[x > y ? 0 : 1]++
          const champ = score.indexOf(2)
          if (champ >= 0) return lose(w, c, names[1 - champ], start, shown)
          ask(shown + (x === y ? '<p class="center">Tie! Roll again.</p>' : ''))
        }]])
      }
      function start() { score = [0, 0]; rolls = []; ask() }
      start()
    } },
  { id: 'mathshot', name: 'Tipsy Maths', icon: '➗', type: '1v1 · Drinking', tag: 'Add it up first.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} against ${b(c.opponent)}. Each gets their own row of answers.`, 'Tap the right answer in <b>your row</b> first (keyboard: <b>1 2 3</b> or <b>8 9 0</b>). A wrong tap gives the point away.', 'First to 3 points wins. The loser drinks and is <b>OUT</b>.'],
    play(w, c) {
      const names = [c.caller, c.opponent]
      let score
      function ask() {
        const x = 4 + Math.floor(Math.random() * 16), y = 4 + Math.floor(Math.random() * 16), right = x + y
        const answers = shuffle([right, right + pick([1, 2, 10]), right - pick([1, 2, 3])])
        w.innerHTML = `<p class="center score">${b(names[0])} ${score[0]} : ${score[1]} ${b(names[1])}</p>${big(`${x} + ${y}`, '')}` +
          names.map((n, i) => `<p class="center">${b(n)}</p><div class="row" data-p="${i}">${answers.map(v => `<button class="btn-go">${v}</button>`).join('')}</div>`).join('')
        w.querySelectorAll('[data-p]').forEach(row => [...row.children].forEach(btn => btn.onclick = () => {
          const i = Number(row.dataset.p), winner = Number(btn.textContent) === right ? i : 1 - i
          score[winner]++; winner === i ? sfx.beep(990, .1) : sfx.buzz()
          if (score[winner] === 3) return lose(w, c, names[1 - winner], start)
          ask()
        }))
        const rows = w.querySelectorAll('[data-p]')
        keys(rows[0], Object.fromEntries(['1', '2', '3', '8', '9', '0'].map((k, n) => [k, () => rows[n < 3 ? 0 : 1].children[n % 3].click()])))
      }
      function start() { score = [0, 0]; ask() }
      screen(w, big('➗'), [['Start', start]])
    } },
  { id: 'twister', name: 'Tongue Twister Battle', icon: '👅', type: '1v1 · Drinking', tag: 'Say it three times fast.', min: 2, duel: true,
    rules: c => [`${b(c.caller)} against ${b(c.opponent)}.`, 'Each says the tongue twister <b>three times fast</b>.', 'The group decides who stumbled more. That player drinks and is <b>OUT</b>.'],
    play(w, c) {
      const next = deck(TWISTERS)
      const start = () => { const t = next(); speak(t); screen(w, `${big(esc(t))}<p class="center">Who stumbled more?</p>`, [c.caller, c.opponent].map(n => [esc(n), () => lose(w, c, n, start), 'chip']).concat([['New twister', start, 'ghost']])) }
      start()
    } },
  /* ===== 2v2 ===== */
  { id: 'mindmatch', name: 'Partner Mind Match', icon: '🧠', type: '2v2 · Drinking', tag: 'Think like your partner.', min: 4,
    rules: () => ['The game makes two teams of two.', 'Partners count 3, 2, 1 and each says one word for the topic. <b>Matching words</b> score.', 'First team to 2 points wins. The losing pair drinks and is <b>OUT</b>.'],
    play(w, c) {
      const next = deck(MATCH)
      let teams, score, turn
      function ask() {
        const t = turn % 2, topic = next()
        speak(`${teams[t].join(' and ')}. Name ${topic}.`)
        const done = matched => { if (matched) { score[t]++; sfx.win() } else sfx.buzz(); if (score[t] === 2) return lose(w, c, teams[1 - t], start); turn++; ask() }
        screen(w, `${versus(teams)}<p class="center score">${score[0]} : ${score[1]}</p><p class="cat">Name ${esc(topic)}</p><p class="center">${teamName(teams[t])}, on three!</p>`, [['Matched', () => done(true)], ['Different', () => done(false), 'btn-main']])
      }
      function start() { teams = makeTeams(c); score = [0, 0]; turn = 0; ask() }
      start()
    } },
  { id: 'forbidden', name: 'Describe and Guess', icon: '🗣️', type: '2v2 · Drinking', tag: '30 seconds, no saying the word.', min: 4,
    rules: () => ['The game makes two teams of two.', 'One partner describes the word <b>without saying it</b>. The other guesses. You have 30 seconds.', 'Most words wins. The losing pair drinks and is <b>OUT</b>.'],
    play(w, c) {
      const next = deck(TABOO)
      let teams, score, t
      const ready = () => screen(w, `${versus(teams)}<p class="center">${teamName(teams[t])}: give the screen to ${b(teams[t][0])}. Partner, look away!</p>`, [['Start 30 seconds', turn]])
      function turn() {
        let left = 30
        const word = () => screen(w, `<p class="center"><b class="clock">${left}</b>s · ${score[t]} words</p>${big(esc(next()))}`, [['Got it', () => { score[t]++; sfx.beep(990, .1); word() }], ['Skip', word, 'ghost']])
        word()
        wscope.every(() => {
          left--
          const clock = w.querySelector('.clock'); if (clock) clock.textContent = left
          if (left > 0) return
          wscope.clear(); sfx.buzz()
          if (t === 0) { t = 1; return ready() }
          const detail = `<p class="center">Score ${score[0]} : ${score[1]}</p>`
          if (score[0] === score[1]) return screen(w, big('A tie!') + detail, [['Play again', start]])
          lose(w, c, teams[score[0] > score[1] ? 1 : 0], start, detail)
        }, 1000)
      }
      function start() { teams = makeTeams(c); score = [0, 0]; t = 0; ready() }
      start()
    } },
  { id: 'volley', name: 'Category Volley', icon: '🏐', type: '2v2 · Drinking', tag: 'Five seconds, back and forth.', min: 4,
    rules: () => ['The game makes two teams of two.', 'Take turns naming things in the category, switching teams each time. <b>5 seconds</b> each, no repeats.', 'The pair that misses drinks and is <b>OUT</b>.'],
    play(w, c) {
      const next = deck(VOLLEY)
      let teams, topic, turn
      function go() {
        wscope.clear()
        const t = turn % 2, name = teams[t][Math.floor(turn / 2) % 2]
        let left = 5
        const miss = () => lose(w, c, teams[t], start)
        screen(w, `<p class="cat">${esc(topic)}</p>${big('5', '')}<p class="center">${b(name)}</p>`, [['Said it!', () => { turn++; sfx.beep(990, .06); go() }], ['Missed', miss, 'btn-main']])
        wscope.every(() => { if (--left <= 0) return miss(); w.querySelector('.big').textContent = left; sfx.tick() }, 1000)
      }
      function start() { teams = makeTeams(c); topic = next(); turn = 0; screen(w, `${versus(teams)}<p class="cat">${esc(topic)}</p>`, [['Start', go]]) }
      start()
    } },
  { id: 'relay', name: 'Jingle Relay', icon: '🔔', type: '2v2 · Drinking', tag: 'Tap, swap, tap.', min: 4,
    rules: () => ['The game makes two teams of two, each with its own button.', 'First partner taps <b>15 times</b>, then the second partner taps 15 more (keyboard: <b>A</b> and <b>L</b>).', 'The slower pair drinks and is <b>OUT</b>.'],
    play(w, c) {
      let teams
      function race() {
        const taps = [0, 0]
        w.innerHTML = `<div class="pads">${teams.map(t => `<button class="pad go"><b></b><span></span></button>`).join('')}</div>`
        w.querySelectorAll('.pad').forEach((pad, i) => {
          const show = () => { pad.querySelector('b').textContent = teams[i][taps[i] < 15 ? 0 : 1]; pad.querySelector('span').textContent = `${taps[i]} / 30` }
          pad.onpointerdown = () => { if (Math.max(...taps) >= 30) return; taps[i]++; sfx.tick(); show(); if (taps[i] === 30) lose(w, c, teams[1 - i], start) }
          show()
        })
        const pads = w.querySelectorAll('.pad')
        keys(pads[0], { a: () => pads[0].onpointerdown(), l: () => pads[1].onpointerdown() })
      }
      function start() { teams = makeTeams(c); screen(w, versus(teams), [['Ready, go!', () => { sfx.go(); race() }]]) }
      start()
    } },
  { id: 'synctoast', name: 'Synchronised Toast', icon: '🥂', type: '2v2 · Drinking', tag: 'Stop together, without looking.', min: 4,
    rules: () => ['The game makes two teams of two.', 'Partners close their eyes, count to <b>7 seconds</b> and each tap their own button.', 'The pair with the bigger gap between taps drinks and is <b>OUT</b>.'],
    play(w, c) {
      let teams, gaps
      function ready() {
        const t = gaps.length
        screen(w, `${versus(teams)}<p class="center">${teamName(teams[t])}: eyes closed after you press start.</p>`, [['Start', () => {
          const times = [null, null]
          screen(w, `${big('🤫')}<p class="center">Tap your own name at 7 seconds.</p>`, teams[t].map((n, i) => [esc(n), () => {
            if (times[i] !== null) return
            times[i] = Date.now(); sfx.tick()
            if (times.includes(null)) return
            gaps.push(Math.abs(times[0] - times[1]) / 1000)
            if (gaps.length < 2) return ready()
            const detail = `<p class="center">Gaps: ${gaps[0].toFixed(2)}s and ${gaps[1].toFixed(2)}s</p>`
            if (gaps[0] === gaps[1]) return screen(w, big('A tie!') + detail, [['Play again', start]])
            lose(w, c, teams[gaps[0] > gaps[1] ? 0 : 1], start, detail)
          }]))
        }]])
      }
      function start() { teams = makeTeams(c); gaps = []; ready() }
      start()
    } }
]
