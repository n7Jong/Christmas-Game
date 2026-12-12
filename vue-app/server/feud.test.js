import test from 'node:test'
import assert from 'node:assert/strict'
import { createFeud } from './feud.js'
import { findAnswer } from './match.js'

const surveys = [{ q: 'Q', answers: [{ text: 'Lechon', points: 40, also: ['roast pig'] }, { text: 'Fruit salad', points: 20 }, { text: 'Ham', points: 10 }] }]
const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

test('matching is forgiving but not sloppy', () => {
  const a = surveys[0].answers
  assert.equal(findAnswer('um the roast pig', a), 0)
  assert.equal(findAnswer('fruit salads', a), 1)
  assert.equal(findAnswer('hamburger', a), -1)
  assert.equal(findAnswer('', a), -1)
})

test('face-off, three strikes and a steal', () => {
  const g = createFeud(names, surveys, 1)
  g.nextRound()
  const [one] = g.view().faceoff
  assert.ok(g.buzz(one))
  g.say('lechon')
  assert.equal(g.view().phase, 'play')
  assert.equal(g.say('pizza'), false)
  g.strike(); g.strike(); g.strike()
  assert.equal(g.view().phase, 'steal')
  g.say('ham')
  const v = g.view()
  assert.equal(v.phase, 'over')
  assert.equal(v.winner, 1)
  assert.equal(v.teams[1].score, 50)
  assert.match(v.message, /Team Santa, take a sip/)
})

test('phones never receive hidden answers', () => {
  const g = createFeud(names, surveys)
  g.nextRound()
  assert.ok(!JSON.stringify(g.view(false)).includes('Lechon'))
})

test('every survey answer can be reached by saying it', async () => {
  const { readFileSync } = await import('node:fs')
  for (const s of JSON.parse(readFileSync(new URL('./surveys.json', import.meta.url)))) {
    assert.ok(s.answers.length <= 10)
    s.answers.forEach((a, i) => assert.equal(findAnswer(a.text, s.answers), i, `${s.q} ${a.text}`))
  }
})
