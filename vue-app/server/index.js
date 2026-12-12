import express from 'express'
import { WebSocketServer } from 'ws'
import QRCode from 'qrcode'
import http from 'node:http'
import os from 'node:os'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createFeud } from './feud.js'

const PORT = process.env.PORT || 3000
const dist = fileURLToPath(new URL('../dist', import.meta.url))
const surveys = JSON.parse(readFileSync(new URL('./surveys.json', import.meta.url)))
// Only this laptop may run the game, so phones can't peek at answers.
const isLocal = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)

/* ---------- announcer (Kokoro, runs on this PC) ---------- */
const VOICE = process.env.VOICE || 'am_michael'
let tts = null, queue = Promise.resolve()
const cache = new Map()
async function loadVoice() {
  if (process.env.NO_TTS) return
  try {
    console.log('Loading the announcer voice (the first run downloads it, please wait)...')
    const { KokoroTTS } = await import('kokoro-js')
    tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' })
    console.log('Announcer ready.')
  } catch (e) {
    console.log('Announcer voice unavailable, using the browser voice instead:', e.message)
  }
}
function say(text) {
  if (!cache.has(text)) {
    const job = queue.then(async () => Buffer.from((await tts.generate(text, { voice: VOICE })).toWav()))
    queue = job.catch(() => cache.delete(text))
    cache.set(text, job)
    if (cache.size > 200) cache.delete(cache.keys().next().value)
  }
  return cache.get(text)
}

function lanAddress() {
  const found = Object.entries(os.networkInterfaces())
    .filter(([name]) => !/vethernet|virtual|vmware|wsl|loopback|docker/i.test(name))
    .flatMap(([, list]) => list).filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address)
  return found.find(a => a.startsWith('192.168.')) || found[0] || 'localhost'
}

const app = express()
app.get('/api/info', async (req, res) => {
  const url = `http://${process.env.HOST_IP || lanAddress()}:${PORT}/join`
  res.json({ url, qr: await QRCode.toDataURL(url, { margin: 1, width: 320 }), voice: !!tts })
})
app.get('/api/tts', async (req, res) => {
  const text = String(req.query.text || '').slice(0, 300).trim()
  if (!isLocal(req) || !tts || !text) return res.sendStatus(503)
  try { res.type('audio/wav').send(await say(text)) } catch { res.sendStatus(500) }
})
app.use(express.static(dist))
app.get('/join', (req, res) => res.sendFile('index.html', { root: dist }))

/* ---------- live connection: host laptop + player phones ---------- */
const server = http.createServer(app)
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 })
let feud = null, roster = []

const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg))
function broadcast() {
  const joined = [...wss.clients].map(c => c.playerName).filter(Boolean)
  for (const ws of wss.clients) {
    send(ws, { type: 'state', roster, joined, you: ws.playerName || null, feud: feud?.view(ws.isHost) || null })
  }
}

wss.on('connection', (ws, req) => {
  ws.on('message', raw => {
    let m
    try { m = JSON.parse(raw) } catch { return }
    if (m.type === 'host' && isLocal(req)) ws.isHost = true
    else if (m.type === 'join' && roster.includes(m.name)) ws.playerName = m.name
    else if (m.type === 'leave') ws.playerName = null
    else if (m.type === 'buzz' && ws.playerName) feud?.buzz(ws.playerName)
    else if (ws.isHost) {
      if (m.type === 'roster' && Array.isArray(m.names)) roster = m.names.map(String).slice(0, 20)
      if (m.type === 'start' && Array.isArray(m.names) && m.names.length >= 2) { roster = m.names.map(String); feud = createFeud(roster, surveys) }
      if (m.type === 'next') feud?.nextRound()
      if (m.type === 'hostBuzz') feud?.buzz(m.name)
      if (m.type === 'say' && feud && !feud.say(String(m.text))) send(ws, { type: 'nomatch', text: m.text })
      if (m.type === 'award') feud?.award(m.index)
      if (m.type === 'strike') feud?.strike()
      if (m.type === 'end') feud = null
    }
    broadcast()
  })
  ws.on('close', broadcast)
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nHost screen (this laptop):  http://localhost:${PORT}`)
  console.log(`Players' phones (same Wi-Fi): http://${lanAddress()}:${PORT}/join\n`)
  loadVoice()
})
