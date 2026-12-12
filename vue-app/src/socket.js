// One WebSocket that reconnects by itself (phones often sleep).
export function connect(onMessage, onOpen) {
  let ws, closed = false
  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)
    ws.onopen = () => onOpen?.()
    ws.onmessage = e => onMessage(JSON.parse(e.data))
    ws.onclose = () => { if (!closed) setTimeout(open, 1500) }
  }
  open()
  return {
    send: msg => ws.readyState === 1 && ws.send(JSON.stringify(msg)),
    close: () => { closed = true; ws.close() }
  }
}
