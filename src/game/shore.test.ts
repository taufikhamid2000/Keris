import { expect, it } from "vitest";
import { slideAlongBank } from "./shore";

const start = { x: 2, z: 3 };

it("slides along either bank without crossing it", () => {
  const to = { x: 3, z: 5 };
  expect(slideAlongBank(start, to, x => x === 2)).toEqual({ x: 2, z: 5 });
  expect(slideAlongBank(start, to, (_, z) => z === 3)).toEqual({ x: 3, z: 3 });
  expect(slideAlongBank(start, to, () => false)).toBeNull();
});

it("keeps the larger movement when both sides of a corner are clear", () => {
  expect(slideAlongBank(start, { x: 1, z: 0 }, () => true)).toEqual({ x: 2, z: 0 });
  expect(slideAlongBank(start, { x: -1, z: 2 }, () => true)).toEqual({ x: -1, z: 3 });
});

it("stops head-on even with floating point drift", () => {
  expect(slideAlongBank(start, { x: 2, z: 5 }, () => true)).toBeNull();
  expect(slideAlongBank(start, { x: 4, z: 3 + 1e-12 }, () => true)).toBeNull();
});
