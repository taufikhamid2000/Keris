import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { MOTIONS, motionOf, motionOfMesh, settingOf, tagMotion } from "./motion";

const sheet = (w: number, h: number, x: number, y: number, z = 0) => {
  const g = new THREE.PlaneGeometry(w, h, 2, 4);
  g.translate(x, y, z);
  return g;
};

describe("moving parts", () => {
  it("are found by the model's part name, with or without Blender's number", () => {
    expect(motionOf("panji")?.move).toBe("flutter");
    expect(motionOf("panji.012")?.move).toBe("flutter");
    expect(motionOf("tiang_panji")).toBeNull();
    // tebar_layar is a roof, not a sail
    expect(motionOf("tebar_layar")).toBeNull();
    expect(Object.keys(MOTIONS).length).toBeGreaterThan(3);
  });

  it("are found through the group a many-material part is exported as", () => {
    const group = new THREE.Group();
    group.name = "layar.001";
    const mesh = new THREE.Mesh(new THREE.BufferGeometry());
    mesh.name = "layar.001_1";
    group.add(mesh);
    expect(motionOfMesh(mesh)?.move).toBe("billow");
  });

  it("a pennant hangs on at its pole and moves most at the free edge", () => {
    const scene = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 9, 0.1));
    pole.name = "tiang_panji";
    pole.position.set(-0.45, 0, 0);
    scene.add(pole);
    const g = sheet(0.9, 3, 0, 0);
    tagMotion(g, motionOf("panji")!, settingOf(scene));
    const pos = g.attributes.position;
    const local = g.attributes.aLocal;
    for (let i = 0; i < pos.count; i++) expect(local.getX(i)).toBeCloseTo((pos.getX(i) + 0.45) / 0.9, 5);
    // it moves out of its own plane: along z for a pennant spread along x
    expect(g.attributes.aAxis.getZ(0)).toBe(1);
    expect(g.attributes.aMove.getY(0)).toBeLessThanOrEqual(0.5);
  });

  it("with its pole at the other end, hangs on there", () => {
    const scene = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 9, 0.1));
    pole.name = "tiang_panji";
    pole.position.set(0.45, 0, 0);
    scene.add(pole);
    const g = sheet(0.9, 3, 0, 0);
    tagMotion(g, motionOf("panji")!, settingOf(scene));
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(g.attributes.aLocal.getX(i)).toBeCloseTo((0.45 - pos.getX(i)) / 0.9, 5);
  });

  it("a hung lamp is still at its top and swings most at its foot", () => {
    const g = sheet(0.3, 0.6, 0, 2);
    tagMotion(g, motionOf("pelita_gantung")!, settingOf(new THREE.Group()));
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(g.attributes.aLocal.getY(i)).toBeCloseTo((2.3 - pos.getY(i)) / 0.6, 5);
    expect(g.attributes.aLocal.getW(0)).toBeCloseTo(0.6, 5);
  });
});

describe("window shutters and lit windows", () => {
  const house = (z: number) => {
    const scene = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6));
    wall.name = "dinding";
    scene.add(wall);
    const leaves = [-0.6, 0.6].map((x) => {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.04));
      leaf.name = "daun_tingkap";
      leaf.position.set(x, 1, z);
      scene.add(leaf);
      return leaf;
    });
    return { scene, leaves };
  };
  const tagged = (z: number, which: number) => {
    const { scene, leaves } = house(z);
    const g = leaves[which].geometry.clone().translate(leaves[which].position.x, leaves[which].position.y, leaves[which].position.z);
    tagMotion(g, motionOf("daun_tingkap")!, settingOf(scene));
    return g;
  };

  it("each shutter hinges on the side toward its pair", () => {
    for (const [which, hinge] of [[0, -0.39], [1, 0.39]] as const) {
      const g = tagged(3, which);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const reach = Math.abs(pos.getX(i) - hinge);
        expect(g.attributes.aLocal.getX(i)).toBeCloseTo(reach / 0.42, 4);
      }
    }
    // and reaches away from the hinge: the first reaches toward -x, the second toward +x
    expect(Math.sign(tagged(3, 0).attributes.aLocal.getZ(0))).toBe(-1);
    expect(Math.sign(tagged(3, 1).attributes.aLocal.getZ(0))).toBe(1);
  });

  it("swings out from the house, whichever wall it is on", () => {
    expect(tagged(3, 0).attributes.aAxis.getZ(0)).toBe(1);
    expect(tagged(-3, 0).attributes.aAxis.getZ(0)).toBe(-1);
  });

  it("window panes carry their glow", () => {
    const g = sheet(1, 1.5, 0, 2);
    tagMotion(g, motionOf("tingkap")!, settingOf(new THREE.Group()));
    expect(g.attributes.aMove.getX(0)).toBe(5);
    expect(g.attributes.aMove.getY(0)).toBeGreaterThan(0);
  });

  it("a forge's coals carry their own glow, lit by day as well as night", () => {
    const g = sheet(0.6, 0.3, 0, 0.6);
    tagMotion(g, motionOf("bara.001")!, settingOf(new THREE.Group()));
    expect(g.attributes.aMove.getX(0)).toBe(6);
    expect(g.attributes.aMove.getY(0)).toBeCloseTo(motionOf("bara")!.amp, 5);
  });
});

describe("hulls on the water", () => {
  it("ride within their own limits and never in step", async () => {
    const { ROCKING, rockAt } = await import("./motion");
    for (const [name, r] of Object.entries(ROCKING)) {
      let hi = 0;
      for (let t = 0; t < 300; t += 0.1) {
        const k = rockAt(r, t, 0.3);
        hi = Math.max(hi, Math.abs(k.roll));
        expect(Math.abs(k.roll), name).toBeLessThanOrEqual(r.roll + 1e-9);
        expect(Math.abs(k.heave), name).toBeLessThanOrEqual(r.heave + 1e-9);
      }
      expect(hi, name).toBeGreaterThan(r.roll * 0.5);
      expect(rockAt(r, 5, 0.1).roll).not.toBeCloseTo(rockAt(r, 5, 0.6).roll, 3);
    }
  });
});
