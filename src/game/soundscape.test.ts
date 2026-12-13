import { expect, it } from "vitest";
import { waterSound } from "./soundscape";

const bank = (x: number) => x < 0;
const at = (x: number, yaw = 0) => waterSound({ x, z: 0 }, yaw, bank);

it("centres water while afloat and fades it inland", () => {
  expect(at(-1)).toEqual({ volume: 1, pan: 0 });
  expect(at(2).volume).toBeGreaterThan(at(18).volume);
  expect(at(50)).toEqual({ volume: 0, pan: 0 });
});

it("changes stereo sides when the camera turns, without changing volume", () => {
  expect(at(2).pan).toBeGreaterThan(0);
  expect(at(2, Math.PI).pan).toBeCloseTo(-at(2).pan);
  expect(at(2, Math.PI).volume).toBe(at(2).volume);
});
