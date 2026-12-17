// Times are requestAnimationFrame intervals in ms. No information leaves the page.
export function createMonitor() {
  const tiers = [1, .85, .7]
  let tier = 0, mode = 0, warmup = 12, good = 0, slow = 0
  let intervals = []
  const names = ['Auto', 'High', 'Balanced', 'Low']

  function restart() {
    intervals = []
    warmup = 12
    good = slow = 0
  }

  function nextMode() {
    mode = (mode + 1) % names.length
    tier = mode ? mode - 1 : 0
    restart()
    return names[mode]
  }

  function update(ms) {
    if (ms <= 0 || !Number.isFinite(ms)) return
    if (warmup > 0) { warmup--; return }
    intervals.push(ms)
    const total = intervals.reduce((a, b) => a + b, 0)
    if (total < 1000) return
    const avg = total / intervals.length
    intervals.sort((a,b) => a - b)
    const p95 = intervals[Math.ceil(intervals.length * .95) - 1]
    intervals = []
    const result = { fps: 1000 / avg, p95, changed: false }
    if (mode === 0) {
      // Require more headroom to raise quality than to lower it.
      good = avg < 19 ? good + 1 : 0
      slow = avg > 35 ? slow + 1 : 0
      if (slow >= 2 && tier < 2) { tier++; result.changed = true }
      if (good >= 8 && tier > 0) { tier--; result.changed = true }
      if (result.changed) restart()
    }
    return result
  }

  return {
    restart, update, nextMode,
    get scale() { return tiers[tier] },
    get name() { return names[mode] }
  }
}
