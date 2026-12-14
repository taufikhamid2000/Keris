import { expect, it } from "vitest";
import { ACTION_SECONDS } from "./actionSounds";
import { chooseVoice, guardVolume, VOICES, type GameCue } from "./cueMix";
import { CUE_RATE, CUE_SECONDS } from "./gameplayAudio";

const active = (...cues: GameCue[]) => cues.map((cue, i) => ({ cue, until: 1 + i / 10 }));

it("keeps four effects and the full mono sample bank under 300 KiB", () => {
  const bytes = Object.values({ ...CUE_SECONDS, ...ACTION_SECONDS })
    .reduce((sum, t) => sum + Math.round(t * CUE_RATE) * Float32Array.BYTES_PER_ELEMENT, 0);
  expect(bytes).toBeLessThan(300 * 1024);
  expect(VOICES).toBe(4);
});

it("lets an alarm interrupt a notice and suppresses other guards until it ends", () => {
  const voices = active("parry", "notice", "roll", "dirt");
  expect(chooseVoice(voices, "notice", 0)).toBe(-1);
  expect(chooseVoice(voices, "alarm", 0)).toBe(1);
  voices[1].cue = "alarm";
  expect(chooseVoice(voices, "notice", 1)).toBe(-1);
  expect(chooseVoice(voices, "alarm", 1)).toBe(-1);
  expect(chooseVoice(voices, "alarm", 2)).toBeGreaterThanOrEqual(0);
  expect(guardVolume(3)).toBe(1);
  expect(guardVolume(10)).toBeGreaterThan(guardVolume(22));
  expect(guardVolume(40)).toBe(0);
});

it("protects important sounds, choosing a free voice before interrupting anything", () => {
  const full = active("parry", "hurt", "heavyHit", "roll");
  expect(chooseVoice(full, "alarm", 0)).toBe(3);
  expect(chooseVoice(full, "alarm", 1.01)).toBe(0);
  full[3].cue = "alarm";
  expect(chooseVoice(full, "timber", 0)).toBe(-1);
  expect(chooseVoice(full, "takedown", 0)).toBe(2);
  expect(chooseVoice(full, "hurt", 0)).toBe(2);
});
