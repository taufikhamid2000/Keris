import * as THREE from "three";
import { DAY } from "./chores.js";
import { facing } from "./hands.js";
import { air, dawn, hour } from "./hours.js";
import { box, dot } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { file } from "./load.js";
import { patch } from "./shading.js";
import { height, out } from "./ship.js";
import { frame, puppet } from "./tackle.js";
import { say } from "./words.js";
const { sin, cos, min, abs, hypot, PI } = Math, V3 = THREE.Vector3;
const STAND = { hip: [0.87, 0], lean: 3, bend: 2, head: 0, l: [0.1, 0.07, 0.03, 0], r: [-0.1, 0.07, -0.03, 0], L: [0.27, 0.84, 0.1], R: [-0.27, 0.84, 0.08] };
const SQUAT = { hip: [0.42, -0.16], lean: 28, bend: 18, head: -6, l: [0.12, 0.07, 0.16, 0], r: [-0.12, 0.07, 0.1, 0], L: [0.3, 0.3, -0.1], R: [-0.3, 0.3, -0.1] };
const SIT = { hip: [0.15, -0.06], lean: -14, bend: 22, head: 6, l: [0.11, 0.09, 0.66, -30], r: [-0.11, 0.09, 0.62, -30], L: [0.3, 0.1, -0.3], R: [-0.3, 0.1, -0.3] };
const LIE = { hip: [0.13, 0], lean: -87, bend: 3, head: 10, l: [0.1, 0.09, 0.83, -68], r: [-0.1, 0.09, 0.83, -68], L: [0.1, 0.29, -0.2], R: [-0.1, 0.29, -0.18] };
const DOWN = [[0, STAND], [0.7, SQUAT], [1.3, SIT], [2.2, LIE], [9, LIE]], RISE = [[0, LIE], [0.5, LIE], [1.2, SIT], [1.8, SQUAT], [2.4, STAND], [9, STAND]];
const BLACK = 2.7, WAKE = 5.2, END = 7.8;
const SHIP = [4.1, -2.75], [sx, , sz] = out(...SHIP), along = out(SHIP[0] + 1, SHIP[1]), east = Math.atan2(along[0] - sx, along[2] - sz);
export const BEDS = [
  { x: -14.75, z: -44.2, a: PI / 2, h: 4 }, { x: sx, z: sz, a: east, h: 4 },
  ...[-12.9, -11, -7, -5.1].map((x) => ({ x, z: -178.5, a: 0, h: 9 })), ...[6.1, 8, 11, 12.9].map((x) => ({ x, z: -176.5, a: 0, h: 9 }))
];
const NEXT = { evening: "day", night: "day", morning: "day", day: "sunset", sunset: "day" }, ELSE = { evening: [["night", "N"], ["morning", "B"]], night: [["morning", "B"]], morning: [["evening", "N"]], day: [["evening", "N"], ["night", "B"]], sunset: [["evening", "N"], ["night", "B"]] };
const ASK = { morning: "Sleep until dawn", day: "Sleep until the sun is up", sunset: "Rest until sunset", evening: "Rest until evening", night: "Sleep until night" }, SHORT = { morning: "Until dawn", sunset: "Until sunset", evening: "Until evening", night: "Until night" }, WOKE = { morning: "Dawn", day: "A clear day", sunset: "Sunset", evening: "Evening", night: "Night" };

export async function loadRest({ S }) {
  const rest = JSON.parse(new TextDecoder().decode(await file("hero/pose.json"))), gb = new GB(), group = new THREE.Group(), y = height(...SHIP);
  box(gb, 0, 0.012, 0, 0.85, 0.02, 2, [0.2, 0.145, 0.075]);
  box(gb, 0, 0.02, 0, 0.72, 0.02, 1.86, [0.26, 0.19, 0.1]);
  gb.add(new THREE.CapsuleGeometry(0.085, 0.34, 4, 10), mat4([0, 0.09, -0.78], 0, 1, 0, PI / 2), { tint: [0.4, 0.09, 0.06] });
  box(gb, 0.05, 0.06, 0.74, 0.5, 0.08, 0.36, [0.12, 0.17, 0.3]);
  const white = dot(255, 255, 255), full = dot(255, 255, 255);
  white.colorSpace = THREE.SRGBColorSpace;
  const mat = patch(Object.assign(S.kit.mats.thatch.clone(), { map: white, normalMap: dot(128, 128, 255), roughnessMap: full, metalnessMap: full, aoMap: full }), "thatch", { shade: 0.6 });
  const bed = new THREE.InstancedMesh(gb.build(), mat, 1);
  bed.setMatrixAt(0, mat4([sx, y + 0.03, sz], east));
  bed.setColorAt(0, new THREE.Color(1, 1, 1));
  bed.receiveShadow = true;
  group.add(bed);
  S.hideInDeck.push(bed);
  S.hideInWater.push(bed);
  const black = document.createElement("div");
  black.style.cssText = 'position:fixed;inset:0;background:#05080a;color:#ffd79a;display:grid;place-items:center;font:400 24px Georgia,serif;letter-spacing:.12em;opacity:0;pointer-events:none;transition:opacity .8s';
  document.body.append(black);

  let self = null, t = 0, from = null, at = null, to = "morning", done = false;
  const wrap = (a) => Math.atan2(sin(a), cos(a));
  const others = (hero) => hero.parts.find((p) => p.household);
  const taken = (hero, b) => others(hero)?.household.some((h) => hypot(h.p.x - b.x, h.p.z - b.z) < 1.25);
  const pass = (hero) => {
    hour(to);
    if (to === "day" || to === "sunset") S.far?.work(4e3);
    hero.energy = hero.health = 1;
    hero.parts.find((p) => p.hands)?.hands.stock();
    const home = others(hero);
    if (home && hero.z < -120) for (let i = 1; i < 12; i++) {
      home.place((home.clock() + DAY * (0.3 + i * 0.07)) % DAY);
      if (!taken(hero, at)) break;
    }
    black.textContent = say(WOKE[to]);
  };
  const lying = {
    name: "sleep",
    step(h, input, dt) {
      t += dt;
      const k = t < WAKE ? min(1, t / 0.8) : 1 - min(1, Math.max(0, (t - WAKE - 1.9) / 0.6)), e = k * k * (3 - 2 * k);
      h.x = from.x + (at.x - from.x) * e;
      h.z = from.z + (at.z - from.z) * e;
      h.feet = from.y + (at.y - from.y) * e;
      h.heading = from.a + wrap(at.a - from.a) * (t < WAKE ? e : 1);
      if (t > BLACK - 0.8) black.style.opacity = t < WAKE - 0.6 ? 1 : 0;
      if (t > BLACK + 0.2 && !done) {
        done = true;
        pass(h);
      }
      if (t > END) {
        self.release();
        h.mode = null;
        h.feet = h.floor(h.x, h.z, h.feet + 0.1);
        black.textContent = "";
      }
      return 0;
    },
    pose(h, dt) {
      self.release();
      h.hero.move(0, dt);
      const g = h.hero.group;
      g.updateMatrixWorld(true);
      self.lay(t < WAKE ? frame(DOWN, t) : frame(RISE, t - WAKE), min(1, t / 0.2) * (1 - Math.max(0, min(1, (t - END + 0.25) / 0.25))) || 0.001);
    }
  };
  const go = (hero, b, when) => {
    if (hero.mode || hero.action) return;
    self ??= puppet(hero.hero, rest.bones);
    from = { x: hero.x, z: hero.z, y: hero.feet, a: hero.heading };
    at = { x: b.x, z: b.z, a: b.a, y: hero.floor(b.x, b.z, hero.feet + 0.3) + 0.035 };
    to = when;
    if (when === "day" || when === "sunset") dawn();
    t = 0;
    done = false;
    hero.moves = [];
    hero.input = null;
    hero.offer = null;
    hero.mode = lying;
  };
  return {
    groups: [group],
    see: [bed],
    beds: BEDS,
    update(hero, cam) {
      group.visible = hypot(cam.position.x - sx, cam.position.z - sz) < 22;
      if (hero.mode !== lying && black.style.opacity > 0) black.style.opacity = 0;
      if (!hero.mode && !hero.action && !hero.offer && !(hero.parts.find((p) => p.guards)?.level > 0)) {
        const b = BEDS.filter((b) => facing(hero, b.x, b.z).d < 1.15 && abs(hero.floor(b.x, b.z, hero.feet + 0.3) - hero.feet) < 0.3 && !taken(hero, b))[0];
        if (b) {
          const next = NEXT[air.name];
          hero.offer = { text: say(ASK[next]), label: next === "sunset" ? "Rest" : "Sleep", first: true, go: () => go(hero, b, next) };
          for (const [when, key] of ELSE[air.name]) hero.acts.push({ label: say(SHORT[when]), key, go: () => go(hero, b, when) });
        }
      }
    }
  };
}
