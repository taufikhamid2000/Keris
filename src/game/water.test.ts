import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { makeGround, unpackSplat } from "./ground";
import { WATER, WATER_DEPTH, WATER_FX, makeWater, seabedLight, shareWaterDepth, takeWaterDepth, waterData, wavesGLSL } from "./water";

describe("the open map's water data", () => {
  // four grid points: dry land, shallow sea, deep sea, a river 2 m deep with its surface 6 m up
  const H = new Float32Array([3, -1, -40, 4]);
  const W = new Float32Array([-9999, -9999, -9999, 6]);
  const d = waterData(H, W, -9000);
  const depth = (i: number) => (d[i * 4] / 255) * WATER_DEPTH;

  it("measures depth from the sea (0) or the river's own surface", () => {
    expect(depth(0)).toBe(0);
    expect(depth(1)).toBeCloseTo(1, 0);
    expect(depth(2)).toBe(WATER_DEPTH); // clamped
    expect(depth(3)).toBeCloseTo(2, 0);
  });
  it("marks the river apart from the sea", () => {
    expect([0, 1, 2, 3].map((i) => d[i * 4 + 1])).toEqual([0, 0, 0, 255]);
  });
});

describe("clear shallows", () => {
  it("turn sand turquoise: the water over it takes the red first, and more of everything the deeper it is", () => {
    const [r, g, b] = seabedLight(1);
    expect(r).toBeLessThan(g * 0.6);
    expect(g).toBeGreaterThan(0.75);
    expect(b).toBeGreaterThan(0.75);
    const deeper = seabedLight(6);
    expect(deeper[1]).toBeLessThan(g);
    expect(seabedLight(0)).toEqual([1, 1, 1]);
  });

  it("go to slate-blue offshore: the deep colour is darker and bluer than the shallows'", () => {
    const [sr, sg, sb] = WATER.shallow;
    const [dr, dg, db] = WATER.deep;
    expect(db).toBeGreaterThan(dr);
    expect(db).toBeGreaterThan(dg);
    expect(dr + dg + db).toBeLessThan((sr + sg + sb) / 2);
  });
});

/** what three would hand onBeforeCompile for this material: its own shader pieces, includes still in place */
function compiled(m: THREE.Material, lib: "standard" | "lambert") {
  const sh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib[lib].vertexShader, fragmentShader: THREE.ShaderLib[lib].fragmentShader };
  m.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, undefined as unknown as THREE.WebGLRenderer);
  return sh;
}

describe("the water's material", () => {
  const data = waterData(new Float32Array([-1, -2, -3, -4]), new Float32Array(4).fill(-9999), -9000);

  it("finds every piece of three's shader it changes, on both qualities", () => {
    for (const q of ["high", "low"] as const) {
      const w = makeWater(data, 2, 10, q);
      const sh = compiled(w.material, "standard");
      for (const mark of ["vWorld = (modelMatrix", "wSlope(vWorld.xz, wTime)", "wSunSeen = clamp", "wGlintC", "wFoam = wEdge"]) expect(sh.vertexShader + sh.fragmentShader).toContain(mark);
      expect(sh.uniforms.wDepth).toBeDefined();
      expect(w.material.customProgramCacheKey()).toContain(q);
      w.dispose();
    }
  });

  it("keeps Low light: no seabed work, no contact foam, one octave of chop fewer", () => {
    const low = makeWater(data, 2, 10, "low");
    const high = makeWater(data, 2, 10, "high");
    expect(low.seabed).toBeNull();
    expect(low.material.defines?.W_HIGH).toBeUndefined();
    expect(high.material.defines?.W_HIGH).toBe("");
    expect(high.seabed).not.toBeNull();
    const noise = (s: string) => s.split("wNoise(").length;
    expect(noise(wavesGLSL(false))).toBeLessThan(noise(wavesGLSL(true)));
    low.dispose();
    high.dispose();
  });

  it("shares its clock with the seabed, so the sand's ripples move with the surface's", () => {
    const w = makeWater(data, 2, 10, "high");
    w.update(3700, new THREE.Color());
    expect(w.seabed!.uniforms.wTime.value).toBeCloseTo(100);
    w.dispose();
  });

  it("puts the seabed's tint, bend and caustics into the ground on High only", () => {
    const w = makeWater(data, 2, 10, "high");
    const splat = { map: unpackSplat(new Uint8Array(2 * 2 * 3 * 4), 2), span: 20 };
    const withBed = compiled(makeGround({ size: 16, splat, seabed: w.seabed }).material, "lambert").fragmentShader;
    for (const mark of ["seabedBend(vGround.xz", "seabedTint(outgoingLight", "seabedCaustic(p", "float seabedDepth"]) expect(withBed).toContain(mark);
    const plain = compiled(makeGround({ size: 16, splat }).material, "lambert").fragmentShader;
    expect(plain).not.toContain("seabed");
    expect(plain).toContain("vec2 p = vGround.xz;");
    w.dispose();
  });
});

describe("the contact foam's depth (High)", () => {
  it("is used only the frame after the High look drew it", () => {
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    const depth = new THREE.Texture();
    shareWaterDepth(depth, cam);
    takeWaterDepth();
    expect(WATER_FX.on.value).toBe(1);
    expect(WATER_FX.depth.value).toBe(depth);
    expect(WATER_FX.nearFar.value.y).toBe(500);
    // a frame the High look did not draw (Low, the shadow play): no foam from a stale picture
    takeWaterDepth();
    expect(WATER_FX.on.value).toBe(0);
    expect(WATER_FX.depth.value).toBeNull();
  });
});
