import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadRigs, loadBuilt, Rig, matchClips, ownProportions } from "./models";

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

describe("loading the town cast", () => {
  it("shares one manifest and one library decode while keeping fitted clips separate", async () => {
    const folders = { pendekar: ["character.glb"], guard: ["character.glb"], shared: ["animations.glb"] };
    const fetcher = vi.fn(async () => Response.json({ folders }));
    vi.stubGlobal("fetch", fetcher);
    const load = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async url => ({
      scene: new THREE.Group(),
      animations: url.endsWith("animations.glb") ? [new THREE.AnimationClip("idle", 1, [])] : [],
    } as GLTF));
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      const [roles] = await Promise.all([loadRigs(), loadBuilt("missing")]);
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(load.mock.calls.filter(([url]) => url.endsWith("animations.glb"))).toHaveLength(1);
      expect(roles.guard?.clips.idle).toBeDefined();
      expect(roles.pendekar?.clips.idle).toBeDefined();
      expect(roles.guard?.clips.idle).not.toBe(roles.pendekar?.clips.idle);
      await loadBuilt("missing");
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally {
      info.mockRestore();
      load.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("binds each action only on first use and preserves fallback and one-shot playback", () => {
    const bind = vi.spyOn(THREE.AnimationMixer.prototype, "clipAction");
    try {
      const clips = { walk: new THREE.AnimationClip("walk", 1, []), jump: new THREE.AnimationClip("jump", 1, []) };
      const rig = new Rig({ role: "guard", object: new THREE.Group(), clips }, o => o.clone());
      expect(rig.has("walk")).toBe(true);
      expect(rig.has("run")).toBe(false);
      expect(bind).not.toHaveBeenCalled();
      rig.play("run");
      expect(rig.playing).toBe("walk");
      rig.play("jump");
      rig.play("jump", 0.1, true);
      rig.play("walk");
      expect(bind).toHaveBeenCalledTimes(2);
      expect(bind.mock.results[1].value.loop).toBe(THREE.LoopOnce);
      expect(bind.mock.results[1].value.clampWhenFinished).toBe(true);
      rig.dispose();
    } finally {
      bind.mockRestore();
    }
  });
});
