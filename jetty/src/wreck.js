import * as THREE from "three";
import { SWIM } from "../../src/swim.js";
import { wood as planks } from "./boat.js";
import { air } from "./hours.js";
import { box } from "./istana.js";
import { GB } from "./kit.js";
import { coarse } from "./lean.js";
import { PLACES } from "./map.js";
import { say } from "./words.js";
import { build, JONG } from "./vessel.js";
const { abs, cos, hypot, max, min, PI, sin, sqrt } = Math;
export const WRECK = { x: 66, z: 188, hatch: [1.2, 6.6, 9.1], chest: [0.6, -9], doors: [5, 1.5, -2, -5.5], reward: 120 }, LUNGS = [15, 50];
const { x: X, z: Z, hatch: HOLE, chest: CHEST, doors: DOORS } = WRECK, TALL = 0.6, SIT = -3.86, UNDER = -2.29, TOP = -2.12, GAP = 1.5, ROUNDS = 3, HOLD = 7, RED = 0.3;
const K = { ...JONG, masts: [{ ...JONG.masts[0], h: 13 }, { ...JONG.masts[1], z: 4.7, h: 7.5 }], lamps: [] };

function carcass() {
  const { f, wood } = build(K), extra = new GB(), { p, i } = wood, old = [0.4, 0.34, 0.27], red = [0.75, 0.09, 0.05];
  wood.i = [];
  for (let t = 0; t < i.length; t += 3) {
    const at = (n) => (p[i[t] * 3 + n] + p[i[t + 1] * 3 + n] + p[i[t + 2] * 3 + n]) / 3, [u, y, v] = [0, 1, 2].map(at);
    if (abs(u) > HOLE[0] || v < HOLE[1] || v > HOLE[2] || y < f.deck(v) - 0.3 || y > f.deck(v) + 0.1) wood.i.push(i[t], i[t + 1], i[t + 2]);
  }
  DOORS.forEach((v, n) => {
    const w = f.half(v) - 0.1, s = n % 2 ? -1 : 1, wide = 2 * w - GAP;
    for (let j = 0; j < 9; j++) box(extra, s * (-w + (j + 0.5) * wide / 9), -3.4, v, wide / 9 - 0.03, 2.7 - 0.12 * (j % 3), 0.07, old.map((c) => c * (0.8 + 0.07 * (j * 5 % 4))));
  });
  for (const s of [-1, 1]) box(extra, s * HOLE[0], TOP + 0.3, (HOLE[1] + HOLE[2]) / 2, 0.14, 0.24, HOLE[2] - HOLE[1], old);
  box(extra, HOLE[0] + 0.35, 0, HOLE[1], 0.09, 5, 0.09, old);
  box(extra, HOLE[0] + 0.87, 2.05, HOLE[1], 1, 0.7, 0.02, red);
  box(extra, CHEST[0], -3.55, CHEST[1], 0.8, 0.42, 0.5, [0.9, 0.62, 0.36]);
  for (const o of [-0.25, 0.25]) box(extra, CHEST[0] + o, -3.55, CHEST[1], 0.07, 0.46, 0.54, [1.5, 1.05, 0.3]);
  return { f, wood, extra };
}

function solids(world, f) {
  const add = (u, v, hx, hz, y0, y1) => world.boxes.push({ x: X + u, z: Z + v, hx, hz, a: 0, y0, y1, closed: true }), STEP = 20.2 / 13;
  for (let n = 0; n < 13; n++) {
    const m = -10.4 + (n + 0.5) * STEP, w = f.half(m) - 0.1, open = m > HOLE[1] && m < HOLE[2];
    for (const s of [-1, 1]) {
      add(s * w, m, 0.12, STEP / 2 + 0.1, -9, TOP);
      if (open) add(s * (w + HOLE[0]) / 2, m, (w - HOLE[0]) / 2, STEP / 2, UNDER, TOP);
    }
    if (!open) add(0, m, w, STEP / 2, UNDER, TOP);
  }
  for (const v of [-10.3, 9.7]) add(0, v, f.half(v) + 0.1, 0.12, -9, TOP);
  DOORS.forEach((v, n) => {
    const w = f.half(v) - 0.1;
    add((n % 2 ? 1 : -1) * GAP / 2, v, w - GAP / 2, 0.08, -9, TOP);
  });
  const c = K.cabin;
  add(0, (c.z0 + c.z1) / 2, c.w, (c.z1 - c.z0) / 2, UNDER, -0.9);
  for (const m of K.masts) world.circles.push({ x: X, z: Z + m.z, r: 0.25, y0: -9, y1: 6, closed: true });
  world.floors.push({ x0: X - 4, x1: X + 4, z0: Z - 10.4, z1: Z + 9.8, y: 0, deck: true, at(x, z) {
    const v = (z - Z) / 0.89, a = abs(x - X) / f.half(v), s = a ** (1 / 0.62);
    return a < 1 ? SIT + TALL * (f.keel(v) + (f.deck(v) - f.keel(v)) * (1 - sqrt(1 - s * s)) ** 0.92) + 0.12 : -Infinity;
  } });
}

export async function loadWreck({ S, world, folk }) {
  const { f, wood, extra } = carcass(), group = new THREE.Group(), M = planks(S.deckMesh.children[0].material, 0.05), full = wood.build(), solo = (g) => {
    const o = new THREE.InstancedMesh(g, M, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    Object.assign(o, { receiveShadow: true, frustumCulled: false });
    group.add(o);
    return o;
  }, hull = solo(full);
  hull.scale.y = TALL;
  hull.position.y = SIT;
  hull.setColorAt(0, new THREE.Color(0.62, 0.66, 0.58));
  solo(extra.build());
  group.position.set(X, 0, Z);
  group.userData.own = true;
  group.visible = false;
  S.hideInDeck.push(group);
  S.hideInWater.push(group);
  solids(world, f);
  if (!PLACES.some((p) => p.wreck)) PLACES.push({ name: "The wreck", x: X, z: Z, r: 36, wreck: true });
  let h = null, low = null, seen = false, ready = false, empty = false, round = 0, breath = 1, out = false, leaving = 0;
  const fit = () => SWIM.breath = LUNGS[+ready], part = (n) => h.parts.find((p) => p[n])?.[n], tutor = () => part("fight")?.teacher?.b;
  const speak = (line, s = 3) => tutor() && folk.hail(tutor().name, say(line), s, tutor());
  const stop = () => {
    if (h.mode === mode) h.mode = null;
  };
  const puff = () => {
    if (out) return;
    out = true;
    if (breath > RED) return speak("Too soon. Wait until the bar turns red.");
    if (++round < ROUNDS) return speak("Good. Again, and slower.");
    ready = true;
    fit();
    h.train?.("breath", "stamina", 1);
    h.heard?.push("surface");
    h.tell?.("I can hold my breath much longer now. Long enough for that wreck.", 5);
    speak("That is all it is. Stay calm, and the air lasts.", 4);
    stop();
  };
  const mode = {
    name: "breath",
    step(_, input, dt) {
      if (input.up) puff();
      leaving = hypot(input.x, input.z) > 0.3 ? leaving + dt : 0;
      if (leaving > 0.3) return stop(), 0;
      breath = max(0, min(1, breath + (out ? dt / 1.6 : -dt / HOLD)));
      if (!breath) out = true, h.heard?.push("gasp"), speak("Don’t fight it. Breathe, then start again.");
      else if (out && breath === 1) out = false;
      return 0;
    },
    pose(_, dt) {
      h.hero.move(0, dt);
    }
  };
  const practise = () => {
    Object.assign(h, { mode, moves: [], input: null });
    round = leaving = 0;
    breath = 1;
    out = false;
    speak("Breathe in, and hold. Let it go only when the bar turns red.", 4);
  };
  fit();
  return {
    groups: [group],
    see: [],
    wreck: { practise, puff, get ready() {
      return ready;
    }, get breath() {
      return breath;
    }, get note() {
      return empty ? "Wreck: the hold is empty" : ready ? "Wreck: I can reach the hold now" : seen ? "Wreck: the hold is beyond my breath" : "A wreck";
    } },
    keep: () => ({ wreck: { seen, ready, empty } }),
    recall({ wreck: s }) {
      ({ seen = false, ready = false, empty = false } = s ?? {});
      fit();
    },
    update(hero, cam) {
      h = hero;
      const far = hypot(cam.position.x - X, cam.position.z - Z), u = h.x - X, v = h.z - Z;
      group.visible = far < min(900, 120 + 420 * air.reach);
      if (group.visible) hull.geometry = far < 90 ? full : low ??= coarse(full, 0.13, 2);
      if (h.mode === mode) {
        const red = breath <= RED && !out;
        part("lungs")?.(breath, `${round}/${ROUNDS}`);
        h.acts = [];
        h.offer = { text: say(red ? "Breathe out now" : out ? "Breathe in" : "Hold your breath"), label: "Breathe out", first: true, go: puff };
        return;
      }
      if (h.mode?.name === "swim") {
        if (!empty && hypot(u - CHEST[0], v - CHEST[1]) < 1.5) h.offer = { text: say("Open the chest"), label: "Open the chest", first: true, go() {
          empty = true;
          world.pitis = (world.pitis ?? 0) + WRECK.reward;
          h.heard?.push("coins");
          h.tell?.(say("You found %1 pitis.").replace("%1", WRECK.reward), 4, true);
        } };
        else if (!h.mode.under && !h.offer && hypot(u, v - 7.8) < 3.2) h.offer = { text: say("Look down into the wreck"), label: "Look", go() {
          seen = true;
          h.tell?.(empty ? "Nothing left down there but fish." : ready ? "The hold is at the far end. I have the breath for it now." : "The hold is at the far end. I’d drown before I got there. Pak Damar must know how to hold a breath longer.", 6);
        } };
        return;
      }
      const b = tutor();
      if (seen && !ready && b && !h.mode && !h.action && h.offer?.label === "Spar") h.acts.push({ label: "Train your breath", key: "B", go: practise });
    }
  };
}
