import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { setTerrain } from "./engine/shared";
import { tools } from "./engine/tools";
import type { Box } from "./logic";
import type { World } from "./world";

/** the camera over the player's shoulder at (0, y, 0), looking along +z and down by `pitch` */
function setup({ y = 3, pitch = 0.35, boxes = [] as Box[], guards = [] as object[], world = null as object | null, prey = null as object | null } = {}) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, y, 0);
  camera.lookAt(0, y - Math.sin(pitch), Math.cos(pitch));
  camera.updateMatrixWorld();
  if (world) setTerrain(world as World);
  const fly = vi.fn();
  const hear = vi.fn();
  const huntKill = vi.fn();
  const game = Object.assign(Object.create(tools), {
    camera, guards, world, fly, hear, huntKill,
    solid: new BoxIndex(boxes),
    p: { x: 0, y: y - 2, z: 0 },
    knives: 3, stones: 3, darts: 3, torches: 3, knifeCd: 0,
    scene: new THREE.Scene(), burning: [], flights: [],
    wallet: { arms: ["sumpit"] },
    mods: { knifeStun: 5 },
    ghaib: { onStun: vi.fn() },
    feel: { kick: vi.fn() },
    chron: { add: vi.fn() },
    say: vi.fn(), toast: vi.fn(), startGesture: vi.fn(),
    preyOnRay: (_o: unknown, _d: unknown, tMax: number) => (prey && (prey as { t: number }).t <= tMax ? prey : null),
  }) as Game;
  return { game, fly, hear, huntKill, landed: () => fly.mock.calls[0][2] as THREE.Vector3 };
}

const guard = (z: number, y = 0) => ({ id: 1, x: 0, y, z, dead: false, stun: 0, meter: 0, atk: null, group: { position: { y } } });
const hill = (ground: (x: number, z: number) => number, waterLevel: (x: number, z: number) => number | null = () => null) => ({ ready: true, ground, waterLevel });

afterEach(() => setTerrain(null));

describe("where a throw lands", () => {
  const flat = 3 / Math.tan(0.35); // some 8 m ahead

  it("a missed knife clatters on the ground it was aimed at, not far off under it", () => {
    const near = guard(flat + 6);
    const far = guard(37);
    const { game, hear, landed } = setup({ guards: [near, far] });
    game.tryThrow();
    expect(landed().y).toBeCloseTo(0, 1);
    expect(landed().z).toBeCloseTo(flat, 1);
    expect(hear.mock.calls.map((c) => c[0])).toEqual([near]);
  });

  it("a missed dart ends at the ground", () => {
    const { game, landed } = setup();
    game.shootDart();
    expect(landed().y).toBeCloseTo(0, 1);
  });

  it("knives and stones come down on a hill on the open map, and guards look at that height", () => {
    for (const t of ["tryThrow", "throwStone"] as const) {
      const g = guard(12, 20);
      const { game, hear, landed } = setup({ y: 23, world: hill(() => 20), guards: [g] });
      game[t]();
      expect(landed().y).toBeCloseTo(20, 1);
      expect(landed().z).toBeCloseTo(flat, 1);
      expect(hear).toHaveBeenCalledOnce();
      expect(hear.mock.calls[0][1].y).toBeCloseTo(20, 1);
    }
  });

  it("a rise in the ground stops a level throw", () => {
    const { game, landed } = setup({ pitch: 0, world: hill((_x, z) => (z > 15 ? 8 : 0)) });
    game.throwStone();
    expect(landed().z).toBeCloseTo(15, 1);
  });

  it("lands on the water, not the river bed", () => {
    const { game, landed } = setup({ world: hill(() => -4, () => 0) });
    game.throwStone();
    expect(landed().y).toBeCloseTo(0, 1);
  });

  it("a wall nearer than the ground still stops it", () => {
    const { game, landed } = setup({ boxes: [{ minX: -2, maxX: 2, minY: 0, maxY: 4, minZ: 4, maxZ: 5 }] });
    game.tryThrow();
    expect(landed().z).toBeCloseTo(4, 1);
  });

  it("drops a torch after it hits a wall and starts the ground flame only on landing", () => {
    const { game, hear } = setup({ pitch: 0, boxes: [{ minX: -2, maxX: 2, minY: 0, maxY: 4, minZ: 4, maxZ: 5 }], guards: [guard(6)] });
    game.fly = tools.fly;
    game.launchPoint = (_side, out) => out.copy(game.camera.position);
    game.throwTorch();
    expect(game.flights[0].to).toMatchObject({ y: 3, z: 4 });
    expect(hear).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ y: 0, z: 4 }));
    game.stepFlights(1);
    expect(game.flights[0].falling).toBe(true);
    expect(game.burning).toHaveLength(0);
    game.stepFlights(0.25);
    expect(game.flights[0].mesh.position.y).toBeGreaterThan(0);
    game.stepFlights(1);
    expect(game.flights).toHaveLength(0);
    expect(game.burning[0]).toMatchObject({ y: 0, z: 4 });
    expect(game.burning[0].mesh.visible).toBe(true);
  });

  it("brings a torch aimed into the sky down to terrain, and keeps a direct roof hit on the roof", () => {
    const upward = setup({ y: 13, pitch: -0.35, world: hill(() => 10) });
    upward.game.throwTorch();
    expect(upward.landed().y).toBeGreaterThan(13);
    expect(upward.fly.mock.calls[0][4]).toMatchObject({ y: 10, z: upward.landed().z });
    setTerrain(null);
    const rooftop = setup({ y: 6, boxes: [{ minX: -2, maxX: 2, minY: 2.8, maxY: 3, minZ: 5, maxZ: 27 }] });
    rooftop.game.throwTorch();
    expect(rooftop.fly.mock.calls[0][4]).toBeNull();
    const land = rooftop.fly.mock.calls[0][3] as () => void;
    land();
    expect(rooftop.game.burning[0].y).toBe(3);
  });

  it("still hits a guard standing there, one swimming, and small game on the ground", () => {
    const stood = guard(6);
    const a = setup({ guards: [stood] });
    a.game.tryThrow();
    expect(stood.stun).toBe(5);
    // only head and shoulders out of the water
    const swims = guard(flat + 0.2, -1.2);
    const b = setup({ guards: [swims] });
    b.game.tryThrow();
    expect(swims.stun).toBe(5);
    const c = setup({ prey: { t: 3 / Math.sin(0.35) + 0.5, a: { x: 0, y: 0, z: flat } } });
    c.game.tryThrow();
    expect(c.huntKill).toHaveBeenCalledOnce();
  });
});
