import * as THREE from "three";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { horses } from "./engine/horses";
import { map } from "./engine/map";
import { setTerrain } from "./engine/shared";
import type { Game } from "./engine";
import { DICTS } from "./i18n";
import { BRIDGE, bridgeHeads, WELL } from "./melaka";
import type { Vec2 } from "./logic";
import { levelGround } from "./pads";
import { waymarkers } from "./waymarkers";
import { advanceWalk, placeWalks, type WalkProgress, type WorldWalk } from "./worldWalks";
import { World } from "./world";

const raised = (at: Vec2) => ({ ...at, y: 4 });
const dry = (_x: number, z: number) => Math.abs(z - BRIDGE.z) > 12;
const terrainFiles = ["terrain_h.f32", "terrain_w.f32", "placements.json"].map((name) => `public/models/world/${name}`);

function setup(walks: WorldWalk[]) {
  const planRoute = vi.fn((p: Vec2, to: Vec2) => [{ x: p.x, z: p.z }, to]);
  const game: Game = Object.assign(Object.create(map), {
    world: { ready: true }, worldWalks: walks, walk: null, autoRide: null, dest: null, route: null,
    p: { x: 0, y: 4, z: 0, grounded: true }, scene: new THREE.Scene(), planRoute, toast: vi.fn(),
  });
  return { game, planRoute };
}

describe("Melaka walking routes", () => {
  it("places three named walks and puts the river stops on opposite banks in order", () => {
    const walks = placeWalks(dry, raised);
    expect(walks.map((walk) => walk.id)).toEqual(["river", "royal", "well"]);
    const [, south, north] = walks[0].stops;
    expect(south.z).toBeLessThan(BRIDGE.z);
    expect(north.z).toBeGreaterThan(BRIDGE.z);
    const posts = bridgeHeads(BRIDGE, dry)!;
    for (const sign of [south, north]) {
      expect(Math.min(...posts.map((p) => Math.hypot(p.x - sign.x, p.z - sign.z)))).toBeGreaterThanOrEqual(30);
    }
    for (const lang of ["ms", "en"] as const) {
      for (const walk of walks) {
        expect(DICTS[lang][`map.walk.${walk.id}`]).toBeTruthy();
        for (const stop of walk.stops) expect(DICTS[lang][`map.walk.stop.${stop.name}`]).toBeTruthy();
      }
    }
  });

  it("leaves out a walk whose bridge or a stop cannot be placed", () => {
    const walks = placeWalks(() => false, (at) => at.z === WELL.z - 28 ? null : raised(at));
    expect(walks.map((walk) => walk.id)).toEqual(["royal"]);
  });

  it("accepts each stop in order and only when close to it on foot at ground level", () => {
    const walk = placeWalks(dry, raised)[0];
    const current: WalkProgress = { walk, next: 0 };
    const [first, second] = walk.stops;
    expect(advanceWalk(current, second, true)).toBe(current);
    expect(advanceWalk(current, first, false)).toBe(current);
    expect(advanceWalk(current, { ...first, y: first.y + 3 }, true)).toBe(current);
    expect(advanceWalk(current, first, true)).toEqual({ walk, next: 1 });
    expect(advanceWalk({ walk, next: 3 }, walk.stops[3], true)).toBeNull();
  });

  it("uses the ordinary route planner for each leg and clears the destination when complete", () => {
    const walks = placeWalks(dry, raised);
    const { game, planRoute } = setup(walks);
    game.startWalk("royal");
    for (const stop of walks[1].stops) {
      const target = { x: stop.x, z: stop.z };
      expect(game.dest).toEqual(target);
      expect(planRoute).toHaveBeenLastCalledWith(game.p, target);
      Object.assign(game.p, stop);
      game.stepDestination();
    }
    expect(game.walk).toBeNull();
    expect(game.dest).toBeNull();
    expect(game.route).toBeNull();
  });

  it("lets a regular destination replace the walk", () => {
    const { game } = setup(placeWalks(dry, raised));
    game.startWalk("well");
    game.setDestination(26, 72);
    expect(game.walk).toBeNull();
    expect(game.dest).toEqual({ x: 26, z: 72 });
  });

  it("places waymarkers at the same world coordinates the maps display", () => {
    const [walk] = placeWalks(dry, raised);
    const world = new THREE.Group();
    world.rotation.y = Math.PI;
    world.add(waymarkers([walk]));
    const bounds = new THREE.Box3().setFromObject(world);
    expect(bounds.min.y).toBeCloseTo(4);
    for (const stop of walk.stops) expect(bounds.containsPoint(new THREE.Vector3(stop.x, stop.y + 1, stop.z))).toBe(true);
  });

  it.skipIf(!terrainFiles.every(existsSync))("finds a road route for every leg on the shipped terrain", () => {
    const heights = (file: string) => {
      const b = readFileSync(file);
      return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    };
    const H = heights(terrainFiles[0]);
    const W = heights(terrainFiles[1]);
    const placements = JSON.parse(readFileSync(terrainFiles[2], "utf8"));
    levelGround({ H, W, n: 1025, step: 8000 / 1024, half: 4000 }, placements, -9000);
    const world = new World("");
    Object.assign(world, { H, W, ready: true, loaded: true });
    const game = { world } as unknown as Game;
    setTerrain(world);
    try {
      const walks = placeWalks((x, z) => world.waterLevel(x, z) === null, (at) => {
        const p = horses.clearSpot.call(game, world, at, 48);
        return p ? { ...p, y: world.ground(p.x, p.z) } : null;
      });
      expect(walks).toHaveLength(3);
      for (const walk of walks) for (const [i, stop] of walk.stops.entries()) {
        if (!i) continue;
        const path = map.planRoute.call(game, walk.stops[i - 1], stop);
        expect(path?.length, `${walk.id} to ${stop.name}`).toBeGreaterThan(1);
      }
    } finally {
      setTerrain(null);
      world.dispose();
    }
  });
});
