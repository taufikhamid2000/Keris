// Run in the phone's remote browser console during play. See docs/MOBILE.md.
(() => {
  const game = window.__keris;
  const start = game?.debug();
  if (start?.quality !== "low" || start.phase !== "playing") throw Error("Start playing on Low first.");
  const intervals = [];
  let first, last;
  function frame(now) {
    if (document.hidden || window.__keris !== game || game.phase !== "playing" || game.levelDef.id !== start.level) {
      console.warn("Discarded sample. Stay in play on the same level.");
      return;
    }
    if (first === undefined) first = now;
    else intervals.push(now - last);
    last = now;
    const elapsed = now - first;
    if (elapsed < 30000) {
      requestAnimationFrame(frame);
      return;
    }
    intervals.sort((a, b) => a - b);
    console.table({
      level: start.level,
      pixelRatio: start.pixelRatio,
      fps: +(1000 * intervals.length / elapsed).toFixed(1),
      p95ms: +intervals[Math.ceil(intervals.length * 0.95) - 1].toFixed(1),
      over50ms: intervals.filter(ms => ms > 50).length,
      endDrawCalls: game.debug().drawCalls,
    });
  }
  requestAnimationFrame(frame);
})();
