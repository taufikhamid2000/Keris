import { expect, it, vi } from "vitest";
import type { Game } from "./engine";
import { combat } from "./engine/combat";
import type { Guard } from "./engine/shared";
import { CUE_RATE, CUE_SECONDS, FIRST_STEP, renderCue, stepPhase, stepSurface, stepVolume, type Cue } from "./gameplayAudio";
import type { Stance } from "./logic";
import { newStamina } from "./stamina";

it("keeps the cadence across frame rates and makes a crouch quieter than a walk", () => {
  const walk = { crouched: false, running: false };
  const run = { ...walk, running: true };
  const sprint = { ...run, sprinting: true };
  const creep = { ...walk, crouched: true };
  function count(hz: number, speed: number, stance: Stance) {
    let phase = FIRST_STEP, steps = 0;
    for (let i = 0; i < hz * 5; i++) {
      phase = stepPhase(phase, speed / hz, stance);
      if (phase >= 1) {
        steps++;
        phase %= 1;
      }
    }
    return steps;
  }
  for (const hz of [20, 60, 120]) {
    expect(count(hz, 1.7, creep)).toBe(5);
    expect(count(hz, 3.4, walk)).toBe(8);
    expect(count(hz, 6.2, run)).toBe(11);
    expect(count(hz, 8.2, sprint)).toBe(14);
  }
  expect(stepVolume(creep)).toBeLessThan(stepVolume(walk));
  expect(stepVolume(walk)).toBeLessThan(stepVolume(run));
  expect(stepVolume(run)).toBeLessThan(stepVolume(sprint));
});

it("keeps hills and tidal mud earthy, including below a raised floor", () => {
  expect(stepSurface(12, 12)).toBe("dirt");
  expect(stepSurface(-0.3, 0)).toBe("dirt");
  expect(stepSurface(12.4, 12)).toBe("timber");
});

it("rings on a successful parry only, never on the button press, a miss or a dodge", () => {
  const playCue = vi.fn();
  const game = {
    p: { x: 0, y: 0, z: 1 }, solid: [], mods: { parryWin: 1 }, wpn: { parry: 1 },
    feel: { kick() {} }, chron: { add() {} }, toast() {}, hostileNear: () => null, playCue, parryCd: 0,
  } as unknown as Game;
  const guard = { x: 0, y: 0, z: -6, yaw: 0 } as Guard;
  combat.tryParry.call(game);
  combat.guardStrikes.call(game, guard);
  guard.z = 0;
  game.roll = { t: 0, dx: 0, dz: 1 };
  combat.guardStrikes.call(game, guard);
  expect(playCue).not.toHaveBeenCalled();
  game.roll = null;
  combat.guardStrikes.call(game, guard);
  expect(playCue.mock.calls).toEqual([["parry"]]);
  Object.assign(game, { hp: 2, wet: () => true });
  combat.guardStrikes.call(game, guard);
  expect(playCue.mock.calls).toEqual([["parry"], ["hurt"]]);
});

it("plays one contact even on a finishing blow and one roll only when it starts", () => {
  const playCue = vi.fn();
  const game = {
    ...combat, playCue, p: { x: 0, y: 0, z: 0, grounded: true, yaw: 0 }, tenaga: newStamina(),
    wpn: { damage: 1, heavyDamage: 2 }, guards: [], feel: { kick() {} }, ghaib: { onKill() {} },
    chron: { kill() {} }, dalang: { cue() {} }, level: { hides: [] }, witness: () => false, toast() {},
  } as unknown as Game;
  function target(stagger = 0) {
    return { hp: 1, x: 0, y: 0, z: 1, stagger, agent: { reset() {} } } as unknown as Guard;
  }
  game.strikeGuard(target(), false);
  game.strikeGuard(target(), true);
  game.strikeGuard(target(1));
  game.killGuard(target(), "silent");
  game.tryRoll();
  game.tryRoll();
  expect(playCue.mock.calls.map(([cue]) => cue)).toEqual(["lightHit", "heavyHit", "takedown", "takedown", "roll"]);
});

it("renders short audible cues with headroom and silent ends within 120 KiB", () => {
  const noise = Float32Array.from({ length: CUE_RATE }, (_, i) => Math.sin(i * i * 0.83));
  let bytes = 0;
  for (const cue of Object.keys(CUE_SECONDS) as Cue[]) {
    const samples = new Float32Array(Math.round(CUE_SECONDS[cue] * CUE_RATE));
    renderCue(cue, samples, noise);
    bytes += samples.byteLength;
    const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThan(1);
    expect(Math.abs(samples[0]) + Math.abs(samples[samples.length - 1])).toBe(0);
  }
  expect(bytes).toBeLessThan(120 * 1024);
});
