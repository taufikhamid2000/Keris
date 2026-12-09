import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { horses } from "./horses";
import { GAJAH_RIDE, HORSE, type Horse } from "./shared";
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
