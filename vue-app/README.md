# The Ring (Vue version)

## Run it
1. Install Node.js 22 LTS or newer.
2. Double-click `start-party.bat` (or run `npm install`, then `npm run party`).
3. Open http://localhost:3000 in Chrome or Edge on the laptop and allow the microphone.

Do the first run at home: it installs packages and downloads the announcer voice.
The microphone (speech recognition) needs an internet connection.

## Online (Vercel)
Static hosting has no game server, so the announcer uses the browser's voice and the
Feud has no phone buzzers (press the name of whoever buzzes). For both, run it on the laptop.

## Announcer
The server speaks with Kokoro, a free voice that runs on your laptop. Until it is
ready, or if it fails, the browser's own voice is used. To change the voice, set
`VOICE` (for example `af_heart`) before starting.

## Optional Family Feud
Switch it on in the setup screen. Players join on the same Wi-Fi with the QR code.
Allow Node.js on private networks if Windows Firewall asks.
Edit the questions in `server/surveys.json` (they are made up, not real survey results).

## Folders
- `server/` announcer, phone connection, Family Feud rules
- `src/Host.vue` the laptop screen
- `src/games.js` the mini-games, carried over from the old `index.html`
- `src/core.js` sound and voice
