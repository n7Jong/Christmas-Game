// Snow, garland lights and confetti.
let burst = () => {}
export const burstConfetti = () => burst()
export function startEffects(cv, L) {
  const cx = cv.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
  let W = 0, H = 0, fl = [], conf = [], lw = 0
  const colors = ['#e63946', '#ffd166', '#5cf08a', '#ffffff', '#7ad7ff']
  function size() {
    W = cv.width = innerWidth; H = cv.height = innerHeight
    const n = reduce ? 0 : Math.min(70, Math.round(W / 14))
    fl = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, s: .4 + Math.random(), d: Math.random() * 6 }))
    if (lw !== W) {
      lw = W
      const count = Math.max(10, Math.ceil(W / 38)), cols = ['#ff4d5e', '#ffd166', '#5cf08a', '#7ad7ff']
      L.innerHTML = Array.from({ length: count }, (_, i) => `<i style="--c:${cols[i % 4]};--d:${(i % 5) * .3}s"></i>`).join('')
    }
  }
  burst = () => {
    if (reduce) return
    for (let i = 0; i < 150; i++) conf.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .38, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, c: colors[i % 5], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 0 })
  }
  function frame() {
    cx.clearRect(0, 0, W, H); cx.fillStyle = 'rgba(255,255,255,.85)'
    for (const f of fl) {
      f.y += f.s; f.d += .02; f.x += Math.sin(f.d) * .5
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W }
      cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.3); cx.fill()
    }
    conf = conf.filter(p => p.y < H + 20 && p.life < 260)
    for (const p of conf) {
      p.life++; p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore()
    }
    requestAnimationFrame(frame)
  }
  addEventListener('resize', size); size(); frame()
}
