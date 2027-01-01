import { KINDS } from "./goods.js";
import { buzz } from "./fish.js";
import { file } from "./load.js";
import { puppet } from "./tackle.js";
import { say } from "./words.js";
import * as THREE from "three";
import { wrap } from "./sums.js";
const { sin, cos, min, max, abs, hypot, atan2, random } = Math;
const SQUAT = { hip: [0.42, -0.06, 0], turn: 0, twist: -6, lean: 20, bend: 18, head: -4, look: 0, l: [0.14, 0.07, 0.2, 0, 8], r: [-0.14, 0.09, -0.2, 46, -8], L: [0.2, 0.46, 0.3], R: [-0.08, 0.5, 0.6] };
const GOLD = ["Golden. That smells like Raya.", "Crisp outside. Perfect.", "Now that’s a dinner."], RAW = ["Still raw inside.", "Not yet. It’s still cold in the middle."], BURNT = ["Burnt. Tok would laugh at me.", "That’s charcoal now."];
const SHARED = ["You cooked this? Sit, sit. Eat with us.", "Ah, still hot! You’re a good neighbour.", "Bless your hands. I’ll save you some rice.", "For me? I’ll remember this."], FRUIT = ["For me? Thank you!", "Sweet. Like you, today.", "I was hungry. How did you know?"];

export async function loadCooking({ S, world, folk }) {
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json")));
  let h = null, self = null, hands = null, fire = null, open = 0, w = 0, idle = 0, spat = 0, told = -1, clock = 0, n = 0;
  const at = new THREE.Vector3(), tell = (list, s = 2.6) => h.tell?.(list[n++ % list.length], s);
  const stop = () => {
    const o = hands.held, d = o?.done ?? 0;
    self.release();
    if (h.mode === mode) h.mode = null;
    if (o && d > 0.12) tell(d > 1.35 ? BURNT : d > 0.72 ? GOLD : RAW);
    if (d > 0.72 && d < 1.35) h.did?.add("cook");
  };
  const mode = {
    name: "grill",
    step(_, input, dt) {
      const o = hands.held, d = hypot(fire.x - h.x, fire.z - h.z);
      if (!o || !fire) return stop(), 0;
      h.heading += wrap(atan2(fire.x - h.x, fire.z - h.z) - h.heading) * min(1, dt * 7);
      if (d < 0.86 || d > 1.02) {
        const k = min(1, dt * 6) * (d - 0.94) / d, q = h.push(h.x + (fire.x - h.x) * k, h.z + (fire.z - h.z) * k);
        if (q) h.x = q.x, h.z = q.z;
      }
      idle = h.gripped ? 0 : idle + dt;
      if (w > 0.8 && h.gripped) {
        const was = o.done ?? 0;
        o.done = was + dt * 0.21 / (0.7 + 0.3 * min(3, o.kati ?? 1));
        if ((spat -= dt) < 0) spat = 0.07 + random() * 0.13, h.heard?.push("sizzle");
        for (const k of [0.72, 1.35]) if (was < k && o.done >= k) buzz(60, 0.4);
      }
      if (idle > 0.3 || hypot(input.x, input.z) > 0.3 && !h.gripped) stop();
      return 0;
    },
    pose(_, dt) {
      self.release();
      h.hero.move(0, dt);
      if (h.mode !== mode) return;
      w = min(1, w + dt * 2.6);
      h.hero.group.updateMatrixWorld(true);
      at.set(fire.x + (h.x - fire.x) * 0.17, fire.y + 0.4 + 0.012 * sin(clock * 2.3), fire.z + (h.z - fire.z) * 0.17);
      self.lay({ ...SQUAT, R: h.hero.group.worldToLocal(at.clone()).toArray() }, w * w * (3 - 2 * w));
    }
  };
  const near = () => folk.list.find((p) => {
    if (!p.circle || !p.m?.group.visible || p.brain) return false;
    const dx = p.x - h.x, dz = p.z - h.z, d = hypot(dx, dz);
    return d < 1.7 && (sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.6;
  });
  const update = (hero, cam, dt) => {
    if (!h) {
      h = hero;
      self = puppet(h.hero, rest.bones);
      hands = h.parts.find((p) => p.hands)?.hands;
      fire = world.hearth;
      h.eaten = (o, good) => good && h.did?.add("ate");
    }
    clock += dt;
    if (h.mode !== mode) fire = [world.hearth, ...world.hearths ?? []].reduce((a, b) => a && hypot(a.x - h.x, a.z - h.z) < hypot(b.x - h.x, b.z - h.z) ? a : b, null);
    if (h.fed > 0) h.fed = max(0, h.fed - dt), h.energy = min(1, h.energy + dt * 0.02);
    if (h.mode === mode) {
      const d = hands.held?.done ?? 0, turn = wrap(h.heading + Math.PI - h.yaw), side = h.heading + Math.PI + (turn > 0 ? -1 : 1) * 1.05;
      if ((open += dt) < 1.6 && dt > 0) h.yaw += wrap(side - h.yaw) * min(1, dt * 2.6);
      h.acts = [];
      h.offer = { text: say(d > 1.05 ? "It’s burning! Let go!" : d > 0.72 ? "Golden. Let go now." : "Hold to grill it"), label: "Hold to grill", hold: true, go() {} };
      return;
    }
    const o = hands?.held, k = o && KINDS[o.kind];
    if (!k || h.mode || h.action) return;
    if (k.grill && fire && hypot(fire.x - h.x, fire.z - h.z) < 1.55 && abs(fire.y - h.feet) < 0.6 && (o.done ?? 0) < 1.6) {
      h.offer = { text: say("Hold to grill the %1").replace("%1", say(k.name)), label: "Hold to grill", hold: true, first: true, go() {
        h.mode = mode;
        h.moves = [];
        h.input = null;
        w = idle = open = 0;
      } };
      return;
    }
    if (!k.eat || (o.done ?? 0) >= 1.35) return;
    const p = near();
    if (!p || told > clock) return;
    const cooked = (o.done ?? 0) > 0.72;
    if (!cooked && k.sell) return;
    h.acts.push({ label: say("Share"), key: "R", go() {
      if (hands.refuse(p, o, true)) return;
      told = clock + 1;
      hands.lose();
      h.heard?.push("grabbed");
      const list = cooked ? SHARED : FRUIT;
      folk.hail(p.name, say(list[n++ % list.length]), 3, p);
      if (!o.heard) world.trust = min(3, (world.trust || 0) + (cooked ? 1 : 0.4));
      if (cooked) h.energy = min(1, h.energy + 0.25), h.health = min(1, h.health + 0.2);
      h.did?.add("share");
    } });
  };
  return { groups: [], update, cooking: { mode } };
}
