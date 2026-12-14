import { describe, expect, it } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { talk } from "./engine/talk";
import type { Person } from "./folk";
import type { Box } from "./logic";

const box = (minX: number, maxX: number, minZ: number, maxZ: number, minY: number, maxY: number): Box => ({ minX, maxX, minZ, maxZ, minY, maxY });
const person = (x: number, z: number, over: Partial<Person> = {}): Person => ({ road: 0, s: 0, dir: 1, side: 0, speed: 0, x, y: 0, z, yaw: 0, idle: 0, fear: 0, from: null, cower: false, pace: 0, ...over });

interface Around {
  solid?: Box[];
  folk?: Person[];
  home?: Person[];
  boat?: Person[];
  street?: Person[];
  y?: number;
}
/** whom the player, at the origin, would speak to */
const target = (a: Around) =>
  talk.talkTarget.call({
    p: { x: 0, y: a.y ?? 0, z: 0 },
    solid: new BoxIndex(a.solid ?? []),
    crowd: { live: a.folk ?? [] },
    homes: { people: a.home ?? [] },
    company: null,
    boatPeople: a.boat ?? [],
    street: { talkable: () => a.street ?? [] },
  } as unknown as Game);

const WALL = box(-3, 3, 0.5, 0.6, 0, 3);

describe("whom the player speaks to", () => {
  it("is the nearest, with nothing between", () => {
    const near = person(0, 1);
    expect(target({ folk: [person(0, -2), near] })).toBe(near);
    expect(target({ folk: [person(0, 2.7)] })).toBeNull();
  });

  it("is not someone behind a wall, however near, when another can be reached", () => {
    const open = person(0, -2.2);
    expect(target({ solid: [WALL], home: [person(0, 1)], folk: [open] })).toBe(open);
    expect(target({ solid: [WALL], home: [person(0, 1)] })).toBeNull();
  });

  it("is someone seen through a doorway, and not past its jamb", () => {
    const front = [box(-3, -0.5, 0.5, 0.6, 0, 3), box(0.5, 3, 0.5, 0.6, 0, 3), box(-0.5, 0.5, 0.5, 0.6, 2, 3)];
    const inside = person(0, 1.5);
    expect(target({ solid: front, home: [inside] })).toBe(inside);
    expect(target({ solid: front, home: [person(1.6, 1)] })).toBeNull();
  });

  it("is a trader over a counter heaped with goods, or under a low awning", () => {
    const trader = person(0, 1.6);
    expect(target({ solid: [box(-1, 1, 0.6, 1.1, 0, 1.25)], home: [trader] })).toBe(trader);
    expect(target({ solid: [box(-2, 2, 0.4, 2, 1.3, 1.6)], home: [trader] })).toBe(trader);
  });

  it("is a boatman alongside, from a jetty well above him", () => {
    const boatman = person(0, 1.8, { y: -0.9, pose: "sit" });
    const jetty = box(-3, 3, -4, 0.9, 0.3, 0.6);
    expect(target({ solid: [jetty], boat: [boatman], y: 0.6 })).toBe(boatman);
  });

  it("is one of a street event before a passer-by a little nearer, but not through a wall", () => {
    const passer = person(0, -1);
    const caller = person(1.7, 0);
    expect(target({ folk: [passer], street: [caller] })).toBe(caller);
    expect(target({ folk: [passer], street: [person(2, 0)] })).toBe(passer);
    expect(target({ solid: [WALL], folk: [passer], street: [person(0, 1.2)] })).toBe(passer);
    // nor does a passer-by behind the wall put off one of theirs further away
    const far = person(0, -2.3);
    expect(target({ solid: [WALL], folk: [person(0, 1)], street: [far] })).toBe(far);
  });

  it("is never someone asleep, afraid or on another floor", () => {
    for (const no of [{ lie: true }, { fear: 1 }, { cower: true }, { y: 2 }] as Partial<Person>[]) expect(target({ folk: [person(0, 1, no)] })).toBeNull();
  });
});
