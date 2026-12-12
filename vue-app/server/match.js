// Forgiving comparison of what the microphone heard with the survey answers.
const clean = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[^a-z0-9 ]+/g, ' ')
  .split(' ').filter(w => w && !['a', 'an', 'the', 'my', 'some', 'um', 'uh'].includes(w))
  .map(w => w.length > 3 ? w.replace(/s$/, '') : w)

function near(a, b) {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const rest = (x, y) => a.slice(i + x) === b.slice(i + y)
  return rest(1, 1) || rest(1, 0) || rest(0, 1)
}

export function findAnswer(heard, answers) {
  const words = clean(heard)
  return answers.findIndex(a => [a.text, ...(a.also || [])].some(option => {
    const want = clean(option)
    return want.length && words.some((_, i) => want.every((w, k) => words[i + k] && near(words[i + k], w)))
  }))
}
