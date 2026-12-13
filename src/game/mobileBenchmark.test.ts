import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

function sample() {
  const game = {
    phase: "playing",
    levelDef: { id: "town" },
    debug: () => ({ phase: "playing", quality: "low", level: "town", pixelRatio: 1, drawCalls: 80 }),
  };
  const log = { table: vi.fn(), warn: vi.fn() };
  let tick: (time: number) => void = () => { throw Error("No frame scheduled"); };
  runInNewContext(readFileSync("scripts/mobile-benchmark.js", "utf8"), {
    window: { __keris: game }, document: { hidden: false }, console: log,
    requestAnimationFrame(callback: typeof tick) { tick = callback; },
  });
  return { game, log, tick };
}

it("measures a 30 second sample and counts slow frames", () => {
  const { tick, log } = sample();
  for (let t = 0; t <= 29900; t += 20) tick(t);
  expect(log.table).not.toHaveBeenCalled();
  tick(30000);
  expect(log.table).toHaveBeenCalledWith(expect.objectContaining({ fps: 49.9, p95ms: 20, over50ms: 1 }));
});

it("discards paused gameplay", () => {
  const { tick, log, game } = sample();
  tick(0);
  game.phase = "paused";
  tick(30000);
  expect(log.warn).toHaveBeenCalledOnce();
  expect(log.table).not.toHaveBeenCalled();
});
