import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { LEAF, PLAIN, districtBush, districtPalm, makePlant, spineOf } from "./plants";
import { CELLS, paintAtlas } from "./plantPaint";

const named = (mesh: string, material: string, geo: THREE.BufferGeometry) => {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ name: material }));
  m.name = mesh;
  return m;
};

describe("the leaf atlas", () => {
  it("cuts out its cells, and keeps as much leaf showing when shrunk", () => {
    const levels = paintAtlas();
    const shown = (level: number, name: keyof typeof CELLS) => {
      const { data, width } = levels[level];
      const [cx, cy, span] = CELLS[name];
      const c = width / 4;
      let n = 0;
      for (let y = cy * c; y < (cy + 1) * c; y++) for (let x = cx * c; x < (cx + span) * c; x++) if (data[(y * width + x) * 4 + 3] > 127) n++;
      return n / (c * c * span);
    };
    expect(shown(0, "plain")).toBe(1);
    expect(shown(0, "forest")).toBeGreaterThan(0.3);
    expect(shown(0, "forest")).toBeLessThan(0.95);
    expect(Math.abs(shown(3, "bamboo") - shown(0, "bamboo"))).toBeLessThan(0.08);
    expect(levels[levels.length - 1].width).toBe(1);
  });
});

describe("leafy plants", () => {
  it("fill a model's leaf ball with sprigs about where it was, fewer far off", () => {
    const scene = new THREE.Group();
    scene.add(named("daun001", "daun_hutan", new THREE.IcosahedronGeometry(3, 1).translate(0, 12, 0)), named("batang", "kulit_kayu", new THREE.CylinderGeometry(0.3, 0.4, 10).translate(0, 5, 0)));
    const p = makePlant("pokok_hutan", scene)!;
    expect(p.near.attributes.position.count).toBeGreaterThan(p.far.attributes.position.count);
    p.near.computeBoundingBox();
    const b = p.near.boundingBox!;
    expect(b.max.y).toBeGreaterThan(13.5);
    expect(b.max.y).toBeLessThan(17);
    expect(b.max.x).toBeLessThan(5);
    expect(new Set(p.near.attributes.kind.array)).toContain(LEAF);
  });

  it("reads a frond's line from the heart of the plant out to its tip", () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) for (const w of [-0.3, 0, 0.3]) pts.push(new THREE.Vector3(i * 0.15, 5 - (i / 20) ** 2, w));
    const { spine, wide } = spineOf(pts, new THREE.Vector3(0, 5, 0));
    expect(spine[0].x).toBeLessThan(0.4);
    expect(spine[spine.length - 1].x).toBeGreaterThan(2.6);
    expect(wide).toBeGreaterThan(0.45);
    expect(wide).toBeLessThan(0.75);
  });

  it("leaves a model's fruit as solid colour and builds the district kit", () => {
    const scene = new THREE.Group();
    scene.add(named("buah", "buah_mempelam", new THREE.IcosahedronGeometry(0.2, 0)));
    expect(new Set(makePlant("pokok_mempelam", scene)!.near.attributes.kind.array)).toEqual(new Set([PLAIN]));
    for (const g of [districtPalm(), districtBush()]) expect(g.attributes.kind.count).toBe(g.attributes.position.count);
  });
});
