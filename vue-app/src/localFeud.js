// Runs the Family Feud inside the browser, with the same messages the server uses.
// No phones here: the host presses the "buzzed" buttons.
import { createFeud } from '../server/feud.js'
import surveys from '../server/surveys.json'

export function localFeud(onMessage) {
  let game = null
  return {
    send(m) {
      if (m.type === 'start') game = createFeud(m.names, surveys)
      if (!game) return
      if (m.type === 'next') game.nextRound()
      if (m.type === 'hostBuzz') game.buzz(m.name)
      if (m.type === 'say' && !game.say(m.text)) return onMessage({ type: 'nomatch', text: m.text })
      if (m.type === 'award') game.award(m.index)
      if (m.type === 'strike') game.strike()
      if (m.type === 'end') game = null
      onMessage({ type: 'state', joined: [], feud: game?.view(true) || null })
    },
    close() { game = null }
  }
}
