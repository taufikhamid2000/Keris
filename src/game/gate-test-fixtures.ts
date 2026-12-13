import { afterAll, beforeAll, vi } from "vitest";
import { buildLevel, disposeLevel } from "./level";
import { LEVELS } from "./levels";

// Gate checks use the actual scene and colliders. Floor texture resolution only affects rendering.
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
