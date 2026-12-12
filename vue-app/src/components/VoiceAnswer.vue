<script setup>
// Microphone for the mini-games. If the game shows answer choices, saying one picks it.
// Otherwise the words heard are shown so the group can judge.
import { onBeforeUnmount, ref } from 'vue'
import { findAnswer } from '../../server/match.js'
import { stopVoice } from '../core.js'

const heard = ref(''), note = ref(''), listening = ref(false)
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let mic = null

function stop() {
  if (mic) { mic.onresult = mic.onerror = mic.onend = null; mic.abort(); mic = null }
  listening.value = false
}
function pickChoice(text) {
  const buttons = [...document.querySelectorAll('#gWidget .choice:not([disabled])')]
  if (!buttons.length) return
  const answers = buttons.map(b => ({ text: b.textContent, also: [b.textContent.replace(/\(.*?\)/g, '')] }))
  const i = findAnswer(text, answers)
  if (i < 0) note.value = 'That is not one of the choices. Try again or tap one.'
  else buttons[i].click()
}
function listen() {
  if (!Recognition) { note.value = 'Speech recognition needs Chrome or Edge.'; return }
  stop(); stopVoice(); heard.value = ''; note.value = ''
  mic = new Recognition()
  mic.lang = 'en-US'; mic.interimResults = true
  mic.onresult = e => {
    heard.value = [...e.results].map(r => r[0].transcript).join(' ')
    if (e.results[e.results.length - 1].isFinal) pickChoice(heard.value)
  }
  mic.onerror = e => { note.value = `Microphone problem: ${e.error}` }
  mic.onend = () => { listening.value = false }
  mic.start(); listening.value = true
}
function reset() { stop(); heard.value = ''; note.value = '' }
defineExpose({ reset })
onBeforeUnmount(stop)
</script>

<template>
  <div class="voice-answer">
    <button class="btn-go wide" @click="listen">{{ listening ? '🎙️ Listening…' : '🎤 Say the answer' }}</button>
    <p v-if="heard" class="center">Heard: <b>{{ heard }}</b></p>
    <p v-if="note" class="warn small center">{{ note }}</p>
  </div>
</template>
