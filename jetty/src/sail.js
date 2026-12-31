import * as THREE from "three";
import { GB, rope } from "./kit.js";
import { air } from "./hours.js";
import { bank, shoreline } from "./map.js";
import { say } from "./words.js";
import { dial } from "./dial.js";
import { ss, wrap } from "./sums.js";
const { abs, cos, hypot, max, min, PI, sin } = Math, V3 = THREE.Vector3;
export const TOP = 7.6, TURN = 0.95;

export const windAt = (t) => ({ to: -0.55 + 0.75 * sin(t / 190) + 0.25 * sin(t / 61 + 2), force: 0.82 + 0.18 * sin(t / 83 + 1) });
export const heading = (hd) => Math.atan2(-sin(hd), -cos(hd));
export function catches(off) {
  const a = abs(wrap(off));
  return a < PI / 2 ? 0.82 + 0.18 * sin(a) : 1 - ss(PI / 2, 2.55, a);
}
export function glide(b, turn, push, dt, wind) {
  b.hd -= turn * TURN * dt * (0.3 + 0.7 * min(1, abs(b.speed) / 2));
  const drive = catches(wind.to - heading(b.hd)) * wind.force * b.sail * TOP, target = push < 0 ? drive * 0.25 : max(drive, push * 2.4);
  b.speed += (target - b.speed) * min(1, dt * (target > b.speed ? 0.42 : 0.7));
  return [-sin(b.hd) * b.speed * dt, -cos(b.hd) * b.speed * dt];
}

const RUNS = [
  { from: "Nakhoda Rahim, captain from Cambay", at: [-196, -34.5], to: "Pak Teh, net mender", goal: [343, -36], what: "pepper", ask: "Carry his pepper to Pak Teh in Hilir", pay: 16, start: "Mind the wind, and keep it dry. Pak Teh in Hilir, by the nets.", done: "Dry as a bone! Here, you’ve earned it." },
  { from: "Pak Teh, net mender", at: [343, -36], to: "Pak Kassim, fishmonger", goal: [-228.5, -84], what: "dried fish", ask: "Carry his dried fish to Pak Kassim in Upeh", pay: 16, start: "Pak Kassim, at the fish stall in Upeh. Don’t eat any.", done: "And none missing. I counted. Here." }
];

export async function loadSail({ S, world, folk }) {
  const cloth = Object.assign(S.kit.mats.sack.clone(), { side: THREE.DoubleSide, emissive: new THREE.Color(0.17, 0.13, 0.08) }), wood = S.kit.mats.pole;
  cloth.onBeforeCompile = S.kit.mats.sack.onBeforeCompile;
  cloth.customProgramCacheKey = S.kit.mats.sack.customProgramCacheKey;
  const solo = (gb, m) => {
    const o = new THREE.InstancedMesh(gb.build(), m, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.receiveShadow = true;
    o.frustumCulled = false;
    return o;
  };
  const rig = new THREE.Group(), boom = new THREE.Group(), spars = new GB(), arms = new GB(), leaf = new GB(), flag = new GB();
  const stick = (gb, a, b, r) => rope(gb, [new V3(...a), new V3(...a).lerp(new V3(...b), 0.5), new V3(...b)], r, [0.9, 0.72, 0.5]);
  stick(spars, [0, 0.1, 0], [0, 3.55, 0], 0.034);
  stick(arms, [-1.35, 1.2, 0.06], [1.35, 1.5, 0.06], 0.02);
  stick(arms, [-1.15, 2.85, 0.06], [1.35, 3.35, 0.06], 0.022);
  const sheet = new THREE.PlaneGeometry(1, 1, 14, 10), P = sheet.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, x = -1.35 + 0.2 * v + u * (2.7 - 0.2 * v), y = 1.2 + 0.3 * u + v * (1.65 + 0.2 * u);
    P.setXYZ(i, x, y, 0.08 + 0.36 * sin(u * PI) * sin(v * PI));
  }
  sheet.computeVertexNormals();
  leaf.add(sheet, new THREE.Matrix4(), { tint: [1.25, 1.02, 0.7] });
  const rag = new THREE.PlaneGeometry(0.5, 0.13, 5, 1).translate(0.25, 0, 0);
  flag.add(rag, new THREE.Matrix4(), { tint: [1.5, 0.22, 0.14] });
  const mast = solo(spars, wood), yards = solo(arms, wood), sail = solo(leaf, cloth), vane = solo(flag, cloth), load = new GB();
  load.add(new THREE.SphereGeometry(0.24, 12, 8), new THREE.Matrix4().makeScale(1.1, 0.75, 1.2).setPosition(0, 0.24, 1.1), { tint: [1, 0.85, 0.62] });
  load.add(new THREE.SphereGeometry(0.21, 12, 8), new THREE.Matrix4().makeScale(1.1, 0.75, 1.2).setPosition(0.05, 0.22, -1.25), { tint: [0.9, 0.75, 0.55] });
  const sacks = solo(load, cloth);
  vane.position.y = 3.5;
  boom.add(yards, sail);
  rig.add(mast, boom, vane);
  rig.position.z = 0.62;
  rig.visible = sacks.visible = false;
  let h = null, boat = null, body = null, up = false, clock = 0, trim = 0, job = null, wind = windAt(0), done = 0, hint = 0;
  const raise = () => {
    up = !up;
    h.heard?.push("rustle");
    h.tried.sail = (h.tried.sail ?? 0) + 1;
  };
  const beside = (name, r = 2.4) => {
    const p = folk.list.find((q) => q.name === say(name) && !q.gone);
    return p && hypot(p.x - h.x, p.z - h.z) < r && abs(p.y - h.feet) < 1.4 ? p : null;
  };
  const berth = ({ x, z }) => {
    const solid = [...world.circles, ...world.boxes].filter((s) => hypot(s.x - x, s.z - z) < 70);
    for (let r = 4; r < 64; r += 2) for (let i = 0; i < 24; i++) {
      const u = x + sin(i * PI / 12) * r, v = z + cos(i * PI / 12) * r;
      if (min(shoreline(u, v), bank(u, v)) < -5 && !solid.some((s) => hypot(s.x - u, s.z - v) < 3.4 + (s.r ?? max(s.hx, s.hz)))) return { x: u, z: v, speed: 0 };
    }
  };
  return {
    groups: [],
    see: [],
    sail: { raise, berth, runs: RUNS, get up() {
      return up;
    }, get wind() {
      return wind;
    }, get job() {
      return job;
    } },
    keep: () => ({ sail: { job: job && RUNS.indexOf(job), clock: Math.round(clock), done } }),
    recall({ sail }) {
      if (!sail) return;
      job = RUNS[sail.job] ?? null;
      clock = sail.clock ?? 0;
      done = sail.done ?? 0;
    },
    update(hero, cam, dt) {
      if (!h) {
        h = hero;
        const part = h.parts.find((p) => p.boat);
        if (!part) return;
        boat = part.boat;
        body = part.body;
        body.add(rig, sacks);
        boat.wind = wind;
      }
      if (!boat) return;
      clock += dt;
      Object.assign(wind, windAt(clock));
      const on = h.mode?.name === "row" && !h.action;
      if (!on && !h.action) up = false;
      boat.sail = max(0, min(1, (boat.sail ?? 0) + (up ? dt / 1.6 : -dt / 0.9)));
      const k = boat.sail, off = wrap(wind.to - heading(boat.hd)), pull = catches(off) * wind.force;
      rig.visible = on || k > 0 || h.mode?.name === "row";
      sacks.visible = boat.laden = !!job;
      cloth.emissiveIntensity = min(1, air.sky * 0.7);
      sail.scale.y = 0.06 + 0.94 * ss(0, 1, k);
      sail.position.y = 1.2 * (1 - sail.scale.y);
      yards.visible = k > 0.02;
      const goal = max(-1.15, min(1.15, off * 0.5)), shake = k * (1 - min(1, pull * 1.6)) * 0.12 * sin(clock * 23);
      trim += (goal - trim) * min(1, dt * 2.2);
      boom.rotation.y = trim + shake;
      sail.scale.z = (0.25 + 0.95 * pull) * (abs(off) > 2.4 ? -0.4 : 1);
      vane.rotation.y = off - PI / 2 + 0.12 * sin(clock * 7);
      if (dt > 0 && k > 0.1) boat.rolling += sin(off) * k * wind.force * 0.55 * dt * 6;
      h.sailing = on && k > 0.3 ? pull : 0;
      if (h.mode?.name !== "helm") dial(on && k > 0.05 ? { off, pull, trim, sail: k } : null);
      if (on) {
        h.acts.push({ label: up ? "Lower the sail" : "Raise the sail", key: "F", go: raise });
        if (up && pull < 0.12 && (hint -= dt) < 0) hint = 45, h.tell?.("I’m pointing into the wind. I need it at my side or my back.", 4);
        return;
      }
      if (h.mode || h.action) return;
      if (job) {
        const p = beside(job.to), near = hypot(boat.x - h.x, boat.z - h.z) < 130;
        if (p && near) h.offer = { text: say("Hand over the %1").replace("%1", say(job.what)), label: "Deliver", first: true, go() {
          world.pitis = (world.pitis ?? 0) + job.pay;
          h.heard?.push("coins");
          h.tell?.(say("You earned %1 pitis.").replace("%1", job.pay), 3, true);
          folk.hail(p.name, say(job.done), 3.4, p);
          h.train?.("haul", "strength", 0.6);
          job = null;
          done++;
        } };
        return;
      }
      for (const r of RUNS) {
        const p = beside(r.from);
        if (p) h.acts.push({ label: "Take the cargo", key: "B", go() {
          job = r;
          folk.hail(p.name, say(r.start), 4, p);
          h.tell?.(say("%1. The sampan is loaded.").replace("%1", say(r.ask)), 5, true);
          if (hypot(boat.x - p.x, boat.z - p.z) > 70) Object.assign(boat, berth(p) ?? {});
        } });
      }
    }
  };
}
