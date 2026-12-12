import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ANVIL, STATIONED, WorkProps, hasTool } from "./workProps";
import type { Rig } from "./models";

/** a figure at (x, z) turned by yaw, with its two hands where the test puts them (in its own frame: +z ahead, +x its left) */
function figure(x: number, z: number, yaw: number) {
  const group = new THREE.Group();
  group.position.set(x, 2, z);
  group.rotation.y = yaw;
  const body = new THREE.Group();
  const l = new THREE.Object3D();
  l.name = "hand_l";
  const r = new THREE.Object3D();
  r.name = "hand_r";
  body.add(l, r);
  group.add(body);
  const rig = { object: body } as unknown as Rig;
  return { group, rig, l, r };
}
const world = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

describe("at the forge", () => {
  it("the smith and his helper keep to their places, with tools to work", () => {
    expect(STATIONED.has("tempa") && STATIONED.has("embus")).toBe(true);
    expect(hasTool("tempa") && hasTool("embus")).toBe(true);
  });

  for (const yaw of [0, 1.1, -2.5])
    it(`the iron lies on the anvil before the smith, the tongs hold it and the hammer comes down on it (facing ${yaw})`, () => {
      const root = new THREE.Group();
      const props = new WorkProps(root);
      const f = figure(10, -4, yaw);
      root.add(f.group);
      f.l.position.set(0.1, 0.5, 0.4);
      // the hammer fist at the bottom of the blow, a hammer's length off the iron
      f.r.position.set(-0.12, 0.62, 0.4);
      props.update(f, f.group, f.rig, "tempa", true);
      const iron = world(root.getObjectByName("besi_panas")!);
      const anvil = f.group.localToWorld(new THREE.Vector3(0, ANVIL.top, ANVIL.ahead));
      expect(iron.distanceTo(anvil)).toBeLessThan(0.03);
      expect(iron.y).toBeGreaterThan(anvil.y);
      // the head meets the iron
      expect(world(root.getObjectByName("kepala")!).distanceTo(iron)).toBeLessThan(0.03);
      // the tongs run from the left fist to the iron
      const tongs = root.getObjectByName("sepit")!;
      const end = new THREE.Vector3(0, 1, 0).applyQuaternion(tongs.quaternion).multiplyScalar(tongs.scale.y).add(tongs.position);
      expect(end.distanceTo(iron)).toBeLessThan(0.02);
      // raised by his ear, the head is up over the fist and well clear of the iron
      f.r.position.set(-0.18, 0.98, 0.28);
      props.update(f, f.group, f.rig, "tempa", true);
      expect(world(root.getObjectByName("kepala")!).y).toBeGreaterThan(world(f.r).y);
      expect(world(root.getObjectByName("kepala")!).distanceTo(iron)).toBeGreaterThan(0.4);
    });

  it("sparks fly off a blow, and not while the hammer is held still", () => {
    const root = new THREE.Group();
    const props = new WorkProps(root);
    const f = figure(0, 0, 0.4);
    root.add(f.group);
    f.l.position.set(0.1, 0.5, 0.4);
    const lit = () => root.getObjectByName("percik")!.children.filter((s) => s.visible).length;
    f.r.position.set(-0.15, 0.95, 0.3);
    for (let i = 0; i < 5; i++) props.update(f, f.group, f.rig, "tempa", true);
    expect(lit()).toBe(0);
    // down onto the iron, then up again
    for (const y of [0.9, 0.8, 0.7, 0.62, 0.66, 0.72]) {
      f.r.position.set(-0.12, y, 0.4);
      props.update(f, f.group, f.rig, "tempa", true);
    }
    expect(lit()).toBeGreaterThan(3);
  });

  it("each bellows rod hangs straight down from its fist", () => {
    const root = new THREE.Group();
    const props = new WorkProps(root);
    const f = figure(-3, 7, 2.0);
    root.add(f.group);
    f.l.position.set(0.15, 0.95, 0.32);
    f.r.position.set(-0.15, 1.35, 0.32);
    props.update(f, f.group, f.rig, "embus", true);
    for (const [name, hand] of [["omboh_kiri", f.l], ["omboh_kanan", f.r]] as const) {
      const rod = root.getObjectByName(name)!;
      const top = world(rod);
      expect(top.distanceTo(world(hand))).toBeLessThan(0.05);
      // the rod runs down from its top (its own -y stays straight down)
      expect(new THREE.Vector3(0, -1, 0).applyQuaternion(rod.quaternion).y).toBeCloseTo(-1, 5);
    }
  });

  it("puts the tools away when the work stops or it is out of sight", () => {
    const root = new THREE.Group();
    const props = new WorkProps(root);
    const f = figure(0, 0, 0);
    root.add(f.group);
    props.update(f, f.group, f.rig, "tempa", true);
    expect(root.getObjectByName("tukul")).toBeDefined();
    props.update(f, f.group, f.rig, undefined, true);
    expect(root.getObjectByName("tukul")).toBeUndefined();
    props.update(f, f.group, f.rig, "embus", false);
    expect(root.getObjectByName("omboh_kiri")).toBeUndefined();
  });
});
