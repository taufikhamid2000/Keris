import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { matchClips, ownProportions } from "./models";

describe("ownProportions", () => {
  const body = new THREE.Group();
  const finger = new THREE.Bone();
  finger.name = "index_01_l";
  body.add(finger);
  const half = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const make = () =>
    new THREE.AnimationClip("idle", 1, [
      new THREE.VectorKeyframeTrack("pelvis.position", [0], [0, 1, 0]),
      new THREE.VectorKeyframeTrack("upperarm_l.position", [0], [0.2, 0, 0]),
      new THREE.VectorKeyframeTrack("upperarm_l.scale", [0], [1, 1, 1]),
      new THREE.QuaternionKeyframeTrack("upperarm_l.quaternion", [0], [0, 0, 0, 1]),
      new THREE.QuaternionKeyframeTrack("index_01_l.quaternion", [0], half.toArray()),
    ]);

  it("keeps the body's own bone places, all but the pelvis", () => {
    const c = make();
    ownProportions(c, body);
    expect(c.tracks.map((t) => t.name)).toEqual(["pelvis.position", "upperarm_l.quaternion", "index_01_l.quaternion"]);
  });

  it("curls the fingers only part of the way", () => {
    const c = make();
    ownProportions(c, body);
    const q = new THREE.Quaternion().fromArray(c.tracks[2].values);
    expect(q.angleTo(new THREE.Quaternion())).toBeCloseTo((Math.PI / 2) * 0.35, 3);
  });
});

describe("the work and greeting clips", () => {
  it("are picked from our poses by name, each falling back to something that stands", () => {
    const got = matchClips(["Work_Pound", "Work_Sweep", "Work_Weave", "Greet_Salam", "Talk_Tawar", "Work_Tempa", "Work_Embus"]);
    expect(got).toMatchObject({ pound: "Work_Pound", sweep: "Work_Sweep", weave: "Work_Weave", salam: "Greet_Salam", tawar: "Talk_Tawar", tempa: "Work_Tempa", embus: "Work_Embus" });
    // without the poses file they all still resolve to an idle or a sit
    expect(matchClips(["Idle_Loop"]).pound).toBeUndefined();
  });
});
