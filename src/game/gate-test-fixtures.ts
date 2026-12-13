import { afterAll, beforeAll, vi } from "vitest";
import { buildLevel, disposeLevel } from "./level";
import { LEVELS } from "./levels";

// Gate checks build the actual scene and colliders with small, uniform floor textures.
vi.mock(import("./groundFloor"), async (importOriginal) => {
  const groundFloor = await importOriginal();
  const map = { n: 1, a: new Uint8Array(4), b: Uint8Array.of(0, 0, 0, 255) };
  return { ...groundFloor, floorSplat: () => map };
});

vi.mock(import("./ground"), async (importOriginal) => {
  const ground = await importOriginal();
  return { ...ground, makeGround: (options: Parameters<typeof ground.makeGround>[0]) => ground.makeGround({ ...options, size: 8 }) };
});

beforeAll(() => {
  const ctx: unknown = new Proxy(function () {}, { get: () => ctx, apply: () => ctx, set: () => true });
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});

afterAll(() => vi.unstubAllGlobals());

export function buildGateLevel(id: string) {
  return buildLevel(LEVELS.find((level) => level.id === id)!);
}

const collidersByLevel = new Map<string, ReturnType<typeof buildGateLevel>["colliders"]>();

export function gateColliders(id: string) {
  let colliders = collidersByLevel.get(id);
  if (!colliders) {
    const level = buildGateLevel(id);
    colliders = level.colliders;
    disposeLevel(level);
    collidersByLevel.set(id, colliders);
  }
  return colliders;
}
