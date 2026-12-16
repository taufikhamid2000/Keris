import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { HAZE_U, hazeAt, installHaze, writeHaze } from "./haze";
import { KEYS, skyAt } from "./daycycle";

const OPEN = { skyBlend: true, graded: false };
const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

describe("haze", () => {
  it("puts itself into every fogged built-in material, all sharing one set of values", () => {
    installHaze();
    expect(THREE.ShaderChunk.fog_fragment).toContain("hazeCurve");
    expect(THREE.ShaderChunk.color_fragment).toContain("facetTint");
    expect(THREE.ShaderChunk.lights_fragment_end).toContain("hazeShade");
    for (const id of ["standard", "physical", "lambert", "phong", "toon", "basic", "sprite", "points"] as const) {
      // three clones a material's uniforms from these: the haze values must come through as the same object
      const u = THREE.UniformsUtils.clone(THREE.ShaderLib[id].uniforms);
      expect(u.hazeShape.value).toBe(HAZE_U.shape);
      expect(u.hazeFar.value).toBe(HAZE_U.far);
    }
  });

  it("warms toward a low sun, not at noon or at night", () => {
    const dusk = hazeAt(skyAt(0.745), 0.745, OPEN);
    const noon = hazeAt(skyAt(0.5), 0.5, OPEN);
    const night = hazeAt(skyAt(0.95), 0.95, OPEN);
    expect(dusk.glow).toBeGreaterThan(noon.glow * 2);
    expect(night.glow).toBe(0);
  });

  it("fills the valleys most at sunrise", () => {
    const rise = hazeAt(skyAt(0.268), 0.268, OPEN).ground;
    expect(rise).toBeGreaterThan(hazeAt(skyAt(0.5), 0.5, OPEN).ground * 2);
    expect(rise).toBeGreaterThan(hazeAt(skyAt(0.95), 0.95, OPEN).ground * 2);
  });

  it("lights faces warm and shade cool, halved under the High grade", () => {
    const h = hazeAt(skyAt(0.5), 0.5, OPEN);
    expect(h.lit[0]).toBeGreaterThan(h.lit[2]);
    expect(h.shade[2]).toBeGreaterThan(h.shade[0]);
    const g = hazeAt(skyAt(0.5), 0.5, { skyBlend: true, graded: true });
    expect(g.lit[0] - 1).toBeCloseTo((h.lit[0] - 1) / 2);
  });

  it("on a district map fades into the dome's one horizon colour", () => {
    const L = skyAt(0.745);
    const h = hazeAt(L, 0.745, { skyBlend: false, graded: false });
    expect(h.far.getHex()).toBe(L.hor.getHex());
    expect(h.glow).toBe(0);
  });

  it("goes back to three's plain fog and plain light when turned off (Mata Helang)", () => {
    writeHaze(hazeAt(skyAt(0.5), 0.5, OPEN), 1, null, 0.08);
    expect(HAZE_U.shape.w).toBe(1);
    expect(HAZE_U.lit.x).not.toBe(1);
    writeHaze(null, 1, null, 0);
    expect(HAZE_U.shape.w).toBe(0);
    expect([HAZE_U.lit.x, HAZE_U.lit.y, HAZE_U.lit.z, HAZE_U.lit.w]).toEqual([1, 1, 1, 0]);
    expect([HAZE_U.shade.x, HAZE_U.shade.y, HAZE_U.shade.z]).toEqual([1, 1, 1]);
  });
});

describe("the hour's palette", () => {
  it("is pale blue far off by day, and its own colour at each hour", () => {
    const noon = skyAt(0.5).far;
    expect(noon.b).toBeGreaterThan(noon.r);
    const hours = [0.255, 0.31, 0.5, 0.68, 0.745, 0.79, 0.95].map((f) => skyAt(f));
    for (let i = 0; i < hours.length; i++)
      for (let j = i + 1; j < hours.length; j++) {
        const a = hours[i];
        const b = hours[j];
        const d = Math.abs(a.hor.r - b.hor.r) + Math.abs(a.hor.g - b.hor.g) + Math.abs(a.hor.b - b.hor.b) + Math.abs(a.fog.r - b.fog.r) + Math.abs(a.fog.g - b.fog.g) + Math.abs(a.fog.b - b.fog.b);
        expect(d).toBeGreaterThan(0.05);
      }
  });

  it("runs from indigo overhead to coral at the horizon at dusk", () => {
    const d = skyAt(0.745);
    expect(d.top.b).toBeGreaterThan(d.top.r * 1.5);
    expect(d.hor.r).toBeGreaterThan(d.hor.b * 2);
  });

  it("never lets the shade go black", () => {
    for (const k of KEYS) {
      const g = new THREE.Color(k.hemiGround);
      expect(lum(g)).toBeGreaterThan(0.008);
    }
  });
});
