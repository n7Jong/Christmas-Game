// Family Feud rules. No networking here, so it can be tested on its own.
import { findAnswer } from './match.js'

const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1])

export function createFeud(players, surveys, rounds = 3) {
  const mixed = shuffle(players), half = Math.ceil(mixed.length / 2)
  const g = {
    teams: [{ name: 'Team Santa', players: mixed.slice(0, half), score: 0 }, { name: 'Team Elf', players: mixed.slice(half), score: 0 }],
    round: 0, rounds, phase: 'teams', message: '', survey: null, revealed: [], bank: 0, strikes: 0,
    control: null, turn: [0, 0], buzzed: null, firstTry: null, winner: null, deck: shuffle(surveys)
  }

  const player = t => g.teams[t].players[g.turn[t] % g.teams[t].players.length]
  const faceoff = () => [player(0), player(1)]
  const points = i => g.survey.answers[i].points
  const reveal = i => { g.revealed.push(i); g.bank += points(i) }

  function nextRound() {
    if (!['teams', 'roundEnd'].includes(g.phase)) return
    g.round++
    g.survey = g.deck[(g.round - 1) % g.deck.length]
    Object.assign(g, { phase: 'faceoff', revealed: [], bank: 0, strikes: 0, control: null, buzzed: null, firstTry: null, winner: null })
    g.message = `Face-off: ${faceoff().join(' against ')}. Buzz in!`
  }

  function buzz(name) {
    if (g.phase !== 'faceoff') return false
    const team = faceoff().indexOf(name)
    if (team < 0) return false
    g.buzzed = team; g.phase = 'answer'; g.message = `${name} buzzed first. What is your answer?`
    return true
  }

  function takeControl(team) {
    g.control = team; g.phase = 'play'; g.strikes = 0; g.turn[team]++
    g.message = `${g.teams[team].name} is in control. ${player(team)}, your turn.`
    checkCleared()
  }

  function end(team, why) {
    g.teams[team].score += g.bank
    g.winner = team; g.phase = 'roundEnd'
    g.turn[0]++; g.turn[1]++
    g.message = `${why} ${g.teams[team].name} wins ${g.bank} points. ${g.teams[1 - team].name}, take a sip!`
    if (g.round >= g.rounds && g.teams[0].score !== g.teams[1].score) {
      const champ = g.teams[0].score > g.teams[1].score ? 0 : 1
      g.phase = 'over'; g.winner = champ
      g.message += ` ${g.teams[champ].name} wins the Feud!`
    }
  }

  function checkCleared() {
    if (g.phase === 'play' && g.revealed.length === g.survey.answers.length) end(g.control, 'Board cleared!')
  }

  // index is -1 for a wrong answer
  function resolve(index) {
    if (index >= 0 && g.revealed.includes(index)) return
    if (g.phase === 'answer') {
      const team = g.buzzed
      if (index >= 0) reveal(index)
      const mine = { team, points: index >= 0 ? points(index) : 0 }
      if (!g.firstTry) {
        if (index === 0) return takeControl(team)
        g.firstTry = mine; g.buzzed = 1 - team
        g.message = `${faceoff()[1 - team]}, can you beat that?`
      } else {
        const best = mine.points > g.firstTry.points ? mine : g.firstTry
        if (best.points) return takeControl(best.team)
        g.turn[0]++; g.turn[1]++
        g.phase = 'faceoff'; g.firstTry = null; g.buzzed = null
        g.message = `No match. New face-off: ${faceoff().join(' against ')}.`
      }
    } else if (g.phase === 'play') {
      if (index >= 0) {
        reveal(index); g.turn[g.control]++
        g.message = `It's on the board! ${player(g.control)}, your turn.`
        return checkCleared()
      }
      g.strikes++; g.turn[g.control]++
      if (g.strikes < 3) g.message = `Strike ${g.strikes}! ${player(g.control)}, your turn.`
      else { g.phase = 'steal'; g.message = `Three strikes! ${g.teams[1 - g.control].name}, one chance to steal. ${player(1 - g.control)} answers.` }
    } else if (g.phase === 'steal') {
      if (index >= 0) { reveal(index); end(1 - g.control, 'Stolen!') }
      else end(g.control, 'No steal.')
    }
  }

  const answering = () => ['answer', 'play', 'steal'].includes(g.phase)

  return {
    nextRound, buzz,
    // Returns false when nothing matched, so the host can confirm before it counts as wrong.
    say(text) {
      if (!answering()) return true
      const i = findAnswer(text, g.survey.answers)
      if (i < 0 || g.revealed.includes(i)) return false
      resolve(i); return true
    },
    award(i) { if (answering() && g.survey.answers[i]) resolve(i) },
    strike() { if (answering()) resolve(-1) },
    view(forHost) {
      const done = ['roundEnd', 'over'].includes(g.phase)
      const current = g.phase === 'answer' ? faceoff()[g.buzzed] : g.phase === 'play' ? player(g.control) : g.phase === 'steal' ? player(1 - g.control) : null
      return {
        phase: g.phase, round: g.round, rounds: g.rounds, message: g.message, teams: g.teams, bank: g.bank,
        strikes: g.strikes, winner: g.winner, current, faceoff: g.survey ? faceoff() : [],
        question: g.survey && g.phase !== 'teams' ? g.survey.q : '',
        board: g.survey ? g.survey.answers.map((a, i) => done || g.revealed.includes(i)
          ? { shown: true, text: a.text, points: a.points }
          : { shown: false, ...(forHost && { hint: a.text }) }) : []
      }
    }
  }
}
