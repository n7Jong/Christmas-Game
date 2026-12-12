<script setup>
import { computed, ref } from 'vue'
import { connect } from './socket.js'

const state = ref({ roster: [], joined: [], feud: null })
let name = ''
try { name = localStorage.getItem('ring-me') || '' } catch {}
const me = ref(name)
const socket = connect(m => {
  if (m.type !== 'state') return
  state.value = m
  if (me.value && !m.you && m.roster.includes(me.value)) socket.send({ type: 'join', name: me.value })
}, () => socket.send({ type: 'hello' }))

function choose(n) {
  me.value = n
  try { localStorage.setItem('ring-me', n) } catch {}
  socket.send({ type: 'join', name: n })
}
function change() { me.value = ''; socket.send({ type: 'leave' }) }

const feud = computed(() => state.value.feud)
const team = computed(() => feud.value?.teams.find(t => t.players.includes(me.value)))
const canBuzz = computed(() => feud.value?.phase === 'faceoff' && feud.value.faceoff.includes(me.value))
function buzz() { socket.send({ type: 'buzz' }); navigator.vibrate?.(80) }
</script>

<template>
  <main :class="['phone-page', team && (feud.teams[0] === team ? 'santa' : 'elf')]">
    <h1>🎄 The Ring</h1>
    <template v-if="!state.roster.includes(me)">
      <p v-if="!state.roster.length">Waiting for the host to start the game…</p>
      <template v-else>
        <p>Who are you?</p>
        <button v-for="n in state.roster" :key="n" class="chip" :disabled="state.joined.includes(n)" @click="choose(n)">{{ n }}</button>
      </template>
    </template>
    <template v-else>
      <p><b>{{ me }}</b><span v-if="team"> · {{ team.name }} ({{ team.score }})</span></p>
      <p v-if="feud?.question" class="qtext">{{ feud.question }}</p>
      <p>{{ feud ? feud.message || 'Teams are set. Get ready!' : 'Phone connected. The Feud starts when 8 players are left.' }}</p>
      <button class="buzzer" :disabled="!canBuzz" @click="buzz">{{ canBuzz ? 'BUZZ!' : feud?.current === me ? 'YOUR ANSWER!' : 'Wait' }}</button>
      <button class="ghost" @click="change">Not {{ me }}?</button>
    </template>
  </main>
</template>
