import { describe, expect, it } from "vitest";
import { canQueueFollowUp, clearContact } from "./engagement";

describe("follow-up input", () => {
  it("queues a late press only after the current action resolves", () => {
    expect(canQueueFollowUp(0.39, 0.5, true)).toBe(true);
    expect(canQueueFollowUp(0.39, 0.5, false)).toBe(false);
    expect(canQueueFollowUp(0.39, 0.8, true)).toBe(false);
  });
});

describe("close contact", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 0, y: 0, z: 1.5 };
  const wall = { minX: -1, maxX: 1, minY: 0, maxY: 3, minZ: 0.7, maxZ: 0.9 };

  it("blocks both directions through a wall", () => {
    expect(clearContact(a, b, [wall])).toBe(false);
    expect(clearContact(b, a, [wall])).toBe(false);
  });

  it("allows open space and low steps", () => {
    expect(clearContact(a, b, [])).toBe(true);
    expect(clearContact(a, b, [{ ...wall, maxY: 0.25 }])).toBe(true);
  });
});
