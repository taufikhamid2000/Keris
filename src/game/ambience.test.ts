import { afterEach, expect, it, vi } from "vitest";
import { listenToTown } from "./ambience";
import type { Game } from "./engine";
import { ACTION_SECONDS } from "./actionSounds";
import { CUE_SECONDS } from "./gameplayAudio";
import { MOVE_SECONDS } from "./moveSounds";
import { MURMUR } from "./murmur";

/** the noise, and one for each cue */
const BUFFERS = 1 + Object.keys({ ...CUE_SECONDS, ...ACTION_SECONDS, ...MOVE_SECONDS }).length;

/** wind, water and rain */
const LOOPS = 3;

afterEach(() => { vi.unstubAllGlobals(); });

it("uses one gesture, one context and cached sounds, and stops on hide or mute", () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  const win = Object.assign(new EventTarget(), { setInterval: vi.fn<(tick: () => void) => number>(() => 0) });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", page);
  const close = vi.fn(async () => {});
  const param = { value: 0, setTargetAtTime() {} };
  const node = () => ({
    connect: (next: unknown) => next, gain: param, frequency: param, pan: param, playbackRate: param,
    buffer: null, start: vi.fn(), stop: vi.fn(),
  });
  const createBufferSource = vi.fn(node);
  const createBuffer = vi.fn((_channels: number, size: number, rate: number) => ({ duration: size / rate, getChannelData: () => new Float32Array(size) }));
  const createDynamicsCompressor = vi.fn(() => ({ ...node(), threshold: param, knee: param, ratio: param, attack: param, release: param }));
  const ctx = {
    state: "running", sampleRate: 44100, currentTime: 0, close, createBuffer, createBufferSource,
    createGain: node, createBiquadFilter: node, createStereoPanner: node, createDynamicsCompressor,
  };
  vi.stubGlobal("AudioContext", class { constructor() { return ctx; } });
  const game = { p: { x: 0, z: 0 }, phase: "playing", waterAt: () => true } as unknown as Game;
  const dispose = listenToTown(game);
  expect(game.playCue).toBeUndefined();
  win.dispatchEvent(new Event("pointerdown"));
  win.dispatchEvent(new Event("keydown"));
  expect(createBuffer).toHaveBeenCalledTimes(BUFFERS);
  expect(createDynamicsCompressor).toHaveBeenCalledOnce();
  expect(createBufferSource).toHaveBeenCalledTimes(LOOPS);
  const play = game.playCue!;
  play("dirt");
  play("parry");
  play("dirt");
  const [first, ring, second] = createBufferSource.mock.results.slice(LOOPS).map(r => r.value);
  expect(first.stop).toHaveBeenCalledOnce();
  expect(second.buffer).toBe(first.buffer);
  expect(ring.buffer).not.toBe(first.buffer);
  expect(ring.stop).not.toHaveBeenCalled();
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(second.stop).toHaveBeenCalledOnce();
  expect(ring.stop).toHaveBeenCalledOnce();
  play("splash");
  page.hidden = false;
  game.phase = "paused";
  play("parry");
  game.phase = "playing";
  ctx.state = "suspended";
  play("timber");
  expect(createBufferSource).toHaveBeenCalledTimes(LOOPS + 3);
  ctx.state = "running";
  play("notice", 0);
  play("alarm");
  play("alarm");
  play("notice");
  play("heavyHit");
  play("parry");
  play("hurt");
  play("dirt");
  expect(createBufferSource).toHaveBeenCalledTimes(LOOPS + 7);
  expect(createBuffer).toHaveBeenCalledTimes(BUFFERS);
  ctx.currentTime = 1;
  play("alarm");
  expect(createBufferSource).toHaveBeenCalledTimes(LOOPS + 8);
  // the murmur is made a little at each tick, and then starts once, at two speeds
  const tick = win.setInterval.mock.calls[0][0] as () => void;
  for (let i = 0; i < MURMUR.voices + 5; i++) tick();
  expect(createBuffer).toHaveBeenCalledTimes(BUFFERS + 1);
  expect(createBufferSource).toHaveBeenCalledTimes(LOOPS + 10);
  dispose?.();
  expect(game.playCue).toBeUndefined();
  expect(close).toHaveBeenCalledOnce();
});
