import { existsSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { STOPS, STOP_KNOWN, TRAVEL, FERRY_SECONDS, JETTY, cleanStops, fare, ferryAt, ferryDirection, hoursFor, reached, stopById } from "./travel";
import { defaultSave, sanitize } from "./save";
import { DAY } from "./daycycle";
import type { Game } from "./engine";
import { boats } from "./engine/boats";
import { map } from "./engine/map";
import { opening } from "./engine/opening";
import { trMsg } from "./hudMsg";
import { levelGround } from "./pads";
import { World, type WorldPlacement } from "./world";
import type { Wallet } from "./trade";

describe("travel", () => {
  it("has the land's named places and the Istana, each once", () => {
    const ids = STOPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("market");
    expect(ids).toContain("istana");
    expect(ids).not.toContain("strait_of_melaka");
  });

  it("charges by the distance, at least the least fare, and takes hours", () => {
    expect(fare({ x: 0, z: 0 }, { x: 10, z: 0 })).toBe(TRAVEL.min);
    expect(fare({ x: 0, z: 0 }, { x: 3000, z: 0 })).toBe(9);
    expect(hoursFor({ x: 0, z: 0 }, { x: 5760, z: 0 })).toBeCloseTo(1, 5);
  });

  it("a stop is known once the player has been near it", () => {
    const s = STOPS[0];
    expect(reached({ x: s.at.x + STOP_KNOWN - 5, z: s.at.z }, [])).toContain(s.id);
    expect(reached({ x: s.at.x + STOP_KNOWN + 5, z: s.at.z }, [])).not.toContain(s.id);
    expect(reached(s.at, [s.id])).not.toContain(s.id);
  });

  it("the save keeps real stops only", () => {
    expect(cleanStops(["market", "bogus", "market", 4])).toEqual(["market"]);
    expect(sanitize({ ...defaultSave(), stops: ["istana", "x"] }).stops).toEqual(["istana"]);
  });
});

const from = { x: 2200, z: -1000 };
const stop = stopById("market")!;
function journey(over: object = {}) {
  const toast = vi.fn();
  const caption = vi.fn();
  const introEnd = vi.fn();
  const pay = vi.fn((w: Wallet) => { g.wallet = w; });
  const g = {
    ...map, ...opening, toast, cb: { onIntro: caption, onIntroEnd: introEnd },
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), camPos: new THREE.Vector3(10, 0, 20),
    phase: "paused", lang: "en", stops: [stop.id], wallet: { pitis: 20 }, dayT: 10,
    p: { ...from, y: 1, yaw: 0, grounded: true }, world: {}, guards: [], pantun: {}, charge: null, boatPeople: [],
    waterY: () => 0.1, clearSpot: (_w: World, at: { x: number; z: number }) => at,
    setPhase: (phase: Game["phase"]) => { g.phase = phase; },
    setW: pay, stopFishing: vi.fn(), lock: vi.fn(), ...over,
  } as unknown as Game;
  return { g, toast, caption, introEnd, pay };
}

describe("the perahu tambang", () => {
  it.each(["watch", "skip"])("sails from the jetty and settles once on arrival (%s)", (how) => {
    const horse = { ...from, speed: 3 };
    const { g, toast, caption, introEnd, pay } = journey({ horse });
    expect(g.fastTravel(stop.id)).toBe(true);
    expect(g.phase).toBe("intro");
    expect(g.horse).toBeNull();
    expect(g.boat?.kind).toBe("tambang");
    expect(g.boatPeople).toHaveLength(1);
    expect(g.fastTravel(stop.id)).toBe(false);
    const start = g.camera.position.clone();
    g.stepIntro(FERRY_SECONDS / 2);
    expect(g.camera.position.distanceTo(start)).toBeGreaterThan(5);
    expect(caption.mock.calls.at(-1)?.[0]).toMatchObject({ fade: 0, opacity: 1, text: expect.stringContaining(stop.name[1]) });
    expect(g.wallet.pitis).toBe(20);
    if (how === "skip") g.skipIntro();
    else g.stepIntro(FERRY_SECONDS / 2);
    g.skipIntro();
    g.finishFerry();
    expect(g.phase).toBe("playing");
    expect(g.scene.children).toHaveLength(0);
    expect(g.boatPeople).toHaveLength(0);
    expect(g.boat).toBeNull();
    expect(g.p).toMatchObject(stop.at);
    expect(Math.hypot(horse.x - g.p.x, horse.z - g.p.z)).toBeCloseTo(3);
    expect(g.dayT).toBeCloseTo(10 + hoursFor(from, stop.at) * DAY.length / 24);
    expect(g.wallet.pitis).toBe(20 - fare(from, stop.at));
    expect(pay).toHaveBeenCalledTimes(1);
    expect(introEnd).not.toHaveBeenCalled();
    expect(trMsg("en", toast.mock.calls.at(-1)![0])).toContain(stop.name[1]);
  });

  it("leaves the rider, clock and wallet alone if the trip is barred", () => {
    for (const blocked of [
      { swim: {} }, { carrying: {} }, { boat: {} }, { chat: {} }, { swing: {} }, { charge: 0 }, { kuncian: {} },
      { guards: [{ brain: { state: "search" } }] }, { guards: [{ brain: { state: "alert" } }] },
      { stops: [] }, { wallet: { pitis: 0 } }, { clearSpot: () => null }, { p: { ...stop.at, grounded: true } },
    ]) {
      const { g, pay } = journey(blocked);
      const before = { ...g.p };
      expect(g.fastTravel(stop.id)).toBe(false);
      expect(g.phase).toBe("paused");
      expect(g.p).toEqual(before);
      expect(g.dayT).toBe(10);
      expect(pay).not.toHaveBeenCalled();
      expect(g.scene.children).toHaveLength(0);
    }
  });

  it("can skip immediately and uses the passenger's language", () => {
    const { g, caption } = journey({ lang: "ms" });
    expect(g.fastTravel(stop.id)).toBe(true);
    expect(caption.mock.calls[0][0].text).toContain(stop.name[0]);
    g.skipIntro();
    expect(g.phase).toBe("playing");
    expect(g.boat).toBeNull();
  });

  const files = ["terrain_h.f32", "terrain_w.f32", "placements.json"].map((f) => `public/models/world/${f}`);
  it.skipIf(!files.every(existsSync))("keeps the whole hull afloat on both routes from the actual landing", () => {
    const heights = (path: string) => {
      const b = readFileSync(path);
      return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    };
    const H = heights(files[0]);
    const W = heights(files[1]);
    const placed: WorldPlacement[] = JSON.parse(readFileSync(files[2], "utf8"));
    expect(placed.some((p) => p.asset === "pangkalan" && -p.x === JETTY.x && p.y === JETTY.z && p.yaw_deg === JETTY.yaw)).toBe(true);
    levelGround({ H, W, n: 1025, step: 8000 / 1024, half: 4000 }, placed, -9000);
    const world = new World("");
    Object.assign(world, { H, W });
    try {
      const directions = new Set(STOPS.map((s) => ferryDirection(s.at)));
      expect(directions.size).toBe(2);
      for (const dir of directions) for (let i = 0; i <= 80; i++) {
        const a = ferryAt(i * FERRY_SECONDS / 80, dir);
        expect(boats.worldFits.call({ world } as Game, a.x, a.z, a.yaw, false)).toBe(true);
      }
    } finally {
      world.dispose();
    }
  });
});
