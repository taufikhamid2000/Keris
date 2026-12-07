import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { MOTIONS, motionOf, motionOfMesh, polesOf, tagMotion } from "./motion";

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
    tagMotion(g, motionOf("panji")!, polesOf(scene));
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
    tagMotion(g, motionOf("panji")!, polesOf(scene));
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(g.attributes.aLocal.getX(i)).toBeCloseTo((0.45 - pos.getX(i)) / 0.9, 5);
  });

  it("a hung lamp is still at its top and swings most at its foot", () => {
    const g = sheet(0.3, 0.6, 0, 2);
    tagMotion(g, motionOf("pelita_gantung")!, []);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(g.attributes.aLocal.getY(i)).toBeCloseTo((2.3 - pos.getY(i)) / 0.6, 5);
    expect(g.attributes.aLocal.getW(0)).toBeCloseTo(0.6, 5);
  });
});
