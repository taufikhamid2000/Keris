import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Game } from "./engine";
import { render } from "./engine/render";
import { talk } from "./engine/talk";
import type { Person } from "./folk";
import { trMsg } from "./hudMsg";
import { CAM_FOV, TALK_CAM, aimDrop, listenPose, pastPeople, pickPlace, sayTime, talkPlaces } from "./talkCam";

const eye = { x: 0, y: 1.55, z: 0 };
const face = { x: 0, y: 1.6, z: 2 };
const gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("the camera in a talk", () => {
  it("stands behind the player, over the shoulder nearer to where it was", () => {
    for (const side of [-3, 3]) {
      const [first, second] = talkPlaces(eye, face, { x: side, z: -4 });
      expect(first.z).toBeLessThan(0);
      expect(Math.sign(first.x)).toBe(Math.sign(side));
      expect(Math.sign(second.x)).toBe(-Math.sign(side));
    }
  });
  it("keeps its distance from a face right before the player", () => {
    const close = { x: 0, y: 1.6, z: 0.6 };
    expect(gap(talkPlaces(eye, close, { x: 1, z: -4 })[0], close)).toBeGreaterThanOrEqual(TALK_CAM.near);
  });
  it("goes round before one who will not turn from their work, and only then", () => {
    // at the anvil with his back to the player: his face is on the far side
    expect(talkPlaces(eye, face, { x: 1, z: -4 }, 0)[0].z).toBeGreaterThan(face.z);
    expect(talkPlaces(eye, face, { x: 1, z: -4 }, Math.PI)).toHaveLength(4);
  });
  it("takes the first clear place, comes in nearer when none is, and stays away with no room at all", () => {
    const places = talkPlaces(eye, face, { x: 3, z: -4 });
    expect(pickPlace(places, face, (_, len) => len)).toBe(places[0]);
    expect(pickPlace(places, face, (to, len) => (to === places[0] ? 1 : len))).toBe(places[1]);
    const inched = pickPlace(places, face, () => 1.2)!;
    expect(gap(inched, face)).toBeCloseTo(1.2 - TALK_CAM.wall);
    expect(pickPlace(places, face, () => 0.5)).toBeNull();
  });
  it("sees who stands between, and not who stands beside or behind", () => {
    const to = { x: 0, z: -2 };
    expect(pastPeople(face, to, 4, [{ x: 0.1, z: 0 }])).toBeCloseTo(2);
    expect(pastPeople(face, to, 4, [{ x: 1, z: 0 }, { x: 0, z: 3 }, { x: 0, z: -3 }])).toBe(4);
  });
  it("looks below the face, so it stands above the words", () => {
    expect(aimDrop(3, 40)).toBeGreaterThan(0.3);
    expect(aimDrop(3, 40)).toBeLessThan(0.8);
  });

  const scene = (over: object = {}) => {
    const who = { x: 0, y: 0, z: 2, yaw: Math.PI } as Person;
    const g = {
      ...render, p: { x: 0, y: 0, z: 0 }, camPos: new THREE.Vector3(1, 3, -5), camera: new THREE.PerspectiveCamera(CAM_FOV, 1.7, 0.1, 400),
      solid: [], guards: [], crowd: null, homes: null, company: null, street: null, feel: { reduce: false }, player: { group: { visible: true } }, talkView: null, chat: { who }, ...over,
    } as unknown as Game;
    const look = new THREE.Vector3(0, 1.55, 0);
    const run = (n: number) => {
      for (let i = 0; i < n; i++) {
        g.camera.position.copy(g.camPos);
        g.faceCam(1 / 60, look.clone());
      }
    };
    return { g, who, run };
  };
  it("comes in on the face and goes back just as it was", () => {
    const { g, who, run } = scene();
    run(60);
    expect(g.camera.fov).toBeCloseTo(TALK_CAM.fov);
    g.camera.updateMatrixWorld();
    const at = new THREE.Vector3(0, 1.55, 2).project(g.camera);
    // in the upper half, clear of the panel (the bottom 46% of the screen), and near the middle across
    expect(at.y).toBeGreaterThan(0.2);
    expect(at.y).toBeLessThan(0.8);
    expect(Math.abs(at.x)).toBeLessThan(0.1);
    who.saying = 2;
    g.chat = null;
    run(60);
    expect(who.saying).toBeUndefined();
    expect(g.talkView).toBeNull();
    expect(g.camera.fov).toBe(CAM_FOV);
    expect(g.camera.position.distanceTo(g.camPos)).toBeLessThan(1e-6);
  });
  it("cuts straight there when movement is turned down", () => {
    const { g, run } = scene({ feel: { reduce: true } });
    run(1);
    expect(g.camera.fov).toBe(TALK_CAM.fov);
  });
  it("is let go at once when the talk ends somewhere else (off to a mission)", () => {
    const { g, run } = scene();
    run(60);
    g.chat = null;
    Object.assign(g.p, { x: 500 });
    run(1);
    expect(g.talkView).toBeNull();
  });
  it("leaves the camera be at a chest, where there is no one", () => {
    const { g, run } = scene({ chat: { who: null } });
    run(5);
    expect(g.talkView).toBeNull();
    expect(g.camera.fov).toBe(CAM_FOV);
  });
});

describe("how they hold themselves", () => {
  it("their hands go with their words, and they listen after", () => {
    expect(listenPose(undefined, 1, 0)).not.toBe(listenPose(undefined, 1, 1));
    expect(listenPose("sweep", 0, 0)).toBe("idle");
    expect(listenPose("tawar", 0, 0)).toBe("tawar");
  });
  it("no one gets up to speak, and a smith keeps at his anvil", () => {
    for (const a of ["bersila", "sit", "weave", "tempa", "embus"] as const) expect(listenPose(a, 2, 0)).toBe(a);
  });
  it("longer words take longer", () => {
    expect(sayTime("")).toBe(0);
    expect(sayTime("Ya?")).toBeLessThan(sayTime("Baik-baik saja. Jalan elok-elok, ya."));
  });
});

describe("a talk from its opening", () => {
  const open = (over: object = {}) => {
    const who = { x: 0, y: 0, z: 1, idle: 0, ...over } as Person;
    const g = {
      ...talk, lang: "ms", canTalk: () => true, talkTarget: () => who, talkStreet: () => false, taleWith: () => null, taleHello: () => null, jobTalk: () => null, knownAs: () => null,
      tauntedShops: new Set(), greetedShops: new Set(), boat: null, p: { x: 0, z: 0, yaw: 0, moving: true, running: true }, dayT: 0, chat: null, chatN: 0, hudTimer: 0, greetT: 0,
    } as unknown as Game;
    g.tryTalk();
    return { g, who };
  };
  it("stops the player's legs, and puts the insult out of the hand's way", () => {
    const { g } = open();
    expect(g.p.moving || g.p.running).toBe(false);
    expect(g.chat!.opts).toEqual(["greet", "way", "news", "taunt", "bye"]);
    expect(g.chatHud()!.face).toBe(true);
  });
  it("each thing said is spoken once", () => {
    const { g, who } = open();
    g.voice();
    const first = who.saying!;
    expect(first).toBeCloseTo(sayTime(trMsg("ms", g.chat!.line[0])));
    who.saying = 0;
    g.voice();
    expect(who.saying).toBe(0);
    g.pickChat(g.chat!.opts.indexOf("news"));
    g.voice();
    expect(who.saying).toBeGreaterThan(0);
  });
  it("a greeting is given once, with a salam, and the next press is not an insult", () => {
    const { g, who } = open();
    who.greet = 0;
    g.pickChat(0);
    expect(g.greetT).toBeGreaterThan(0);
    expect(who.greet).toBeGreaterThan(0);
    expect(g.chat!.opts).not.toContain("greet");
    expect(g.chat!.opts[g.chat!.sel]).toBe("way");
  });
  it("one sitting down does not get up to salam", () => {
    expect(open({ pose: "bersila", house: 4 }).who.greet).toBeUndefined();
  });
  it("left and right change column", () => {
    const { g } = open();
    g.chatKey("ArrowRight");
    expect(g.chat!.sel).toBe(3);
    g.chatKey("ArrowLeft");
    expect(g.chat!.sel).toBe(0);
  });
});
