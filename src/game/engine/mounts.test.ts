import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { horses } from "./horses";
import { tools } from "./tools";
import { GAJAH_RIDE, HORSE, TORCH, type Burning, type Guard, type Horse } from "./shared";
import type { Game } from "./index";

const mount = (kind: "kuda" | "gajah", x = 0): Horse => ({
  group: new THREE.Group(),
  x,
  y: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  home: { x, z: 0, yaw: 0 },
  rig: null,
  kind,
  spec: kind === "gajah" ? GAJAH_RIDE : HORSE,
});

describe("the Sultan's elephant", () => {
  it("can be ridden, but is never the horse H whistles for", () => {
    const own = mount("kuda");
    const gajah = mount("gajah", 5);
    const toasts: string[] = [];
    const g = { horse: null, myHorse: own, lastMount: "boat", called: null, crouchToggle: false, swing: null, charge: null, toast: (m: string) => toasts.push(m) } as unknown as Game;
    horses.mountHorse.call(g, gajah);
    expect(g.horse).toBe(gajah);
    expect(g.myHorse).toBe(own);
    // H still whistles for what was last one's own (here the sampan)
    expect(g.lastMount).toBe("boat");
    expect(toasts.at(-1)).toContain("gajahOn");
    // a horse ridden is the one called after
    const other = mount("kuda", 9);
    horses.mountHorse.call(g, other);
    expect(g.myHorse).toBe(other);
    expect(g.lastMount).toBe("horse");
  });
});

describe("an obor on the ground", () => {
  const game = (burning: Burning[], torches: number) => {
    const scene = new THREE.Scene();
    for (const b of burning) scene.add(b.mesh);
    const toasts: string[] = [];
    const g = {
      p: { x: 0, y: 0, z: 0 },
      burning,
      torches,
      tool: "knife",
      lang: "en",
      gest: null,
      poser: null,
      playerRig: null,
      taking: [],
      hudTimer: 0,
      scene,
      torchNight: true,
      toast: (m: string) => toasts.push(m),
      startGesture: tools.startGesture,
      takeAway: tools.takeAway,
      pickTool: tools.pickTool,
    } as unknown as Game;
    return { g, scene, toasts };
  };
  const lying = (x: number, visible = true): Burning => {
    const mesh = new THREE.Group();
    mesh.visible = visible;
    return { x, y: 0, z: 0, t: 20, mesh };
  };

  it("is taken up again with E once it has landed, into the hand, and goes on the belt", () => {
    const b = lying(1);
    const far = lying(TORCH.reach + 0.5);
    const { g, toasts } = game([b, far], 1);
    expect(tools.nearTorch.call(g)).toBe(b);
    tools.takeTorch.call(g, b);
    expect(g.torches).toBe(2);
    expect(g.burning).toEqual([far]);
    expect(b.mesh.parent).toBeNull();
    expect(g.tool).toBe("obor");
    expect(toasts.at(-1)).toContain("torchTaken");
    // one still in the air is not there to take
    const flying = lying(0.5, false);
    expect(tools.nearTorch.call({ ...g, burning: [flying] } as unknown as Game)).toBeNull();
  });

  it("stays where it lies when the belt is full", () => {
    const b = lying(1);
    const { g, toasts } = game([b], TORCH.max);
    tools.takeTorch.call(g, b);
    expect(g.torches).toBe(TORCH.max);
    expect(g.burning).toEqual([b]);
    expect(toasts.at(-1)).toContain("torchFull");
  });

  it("a patrol who falls by night drops his, burning beside him, to be taken up", () => {
    const { g } = game([], 0);
    const body = new THREE.Group();
    const torch = new THREE.Group();
    body.add(torch);
    const guard = { x: 10, y: 2, z: -4, yaw: 0, dead: true, torch } as unknown as Guard;
    tools.dropGuardTorch.call(g, guard);
    expect(guard.torch).toBeNull();
    expect(torch.parent).toBeNull();
    expect(g.burning).toHaveLength(1);
    const b = g.burning[0];
    expect(Math.hypot(b.x - 10, b.z + 4)).toBeLessThan(1);
    expect(b.y).toBe(2);
    expect(b.mesh.parent).toBe(g.scene);
    // by day it simply goes with him
    const day = game([], 0).g;
    const t2 = new THREE.Group();
    const guard2 = { x: 0, y: 0, z: 0, yaw: 0, dead: true, torch: t2 } as unknown as Guard;
    tools.dropGuardTorch.call({ ...day, torchNight: false } as unknown as Game, guard2);
    expect(guard2.torch).toBeNull();
    expect(day.burning).toHaveLength(0);
  });
});
