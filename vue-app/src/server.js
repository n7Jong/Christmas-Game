// Is the game server there? It is on the party laptop, not on static hosting such as Vercel.
export const hasServer = fetch('/api/info')
  .then(r => r.ok ? r.json() : null)
  .then(info => info?.url ? info : null)
  .catch(() => null)
