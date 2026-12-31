import * as THREE from "three";
import { palmOf } from "./blade.js";
import { decking, gangplank } from "./decks.js";
import { deckY, toLocal, toWorld } from "./float.js";
import { loadHero } from "./hero.js";
import { GB, mat4 } from "./kit.js";
import { patch } from "./shading.js";
import { wrap } from "./sums.js";
import { puppet } from "./tackle.js";
import { LANCARAN, pipe, shape } from "./vessel.js";
import { say } from "./words.js";
const { abs, atan2, cos, hypot, max, min, PI, sign, sin } = Math;
const MEN = [
  { who: "rempah", cloth: [0.24, 0.2, 0.18], skin: [0.76, 0.68, 0.61], at: [0.5, 2.9], hp: 4, cd: 0.6, name: "Sea robber" },
  { who: "beras", cloth: [0.4, 0.12, 0.09], skin: [0.7, 0.62, 0.55], at: [-0.6, 4.7], hp: 4, cd: 1.6, name: "Sea robber" },
  { who: "jusuh", cloth: [0.12, 0.11, 0.12], skin: [0.84, 0.76, 0.69], at: [0.1, -1.2], hp: 7, cd: 2.4, weapon: "parang", wary: 0.2, name: "Parut, robber chief" }
];
const GAP = 0.6;

function parang() {
  const gb = new GB(), steel = [0.5, 0.52, 0.54], grip = [0.2, 0.12, 0.07];
  const s = new THREE.Shape([[-0.012, 0.02], [0.016, 0.02], [0.02, -0.12], [0.034, -0.3], [0.03, -0.42], [0.004, -0.49], [-0.012, -0.4], [-0.012, -0.2]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false });
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  gb.add(g, mat4([0, 0, -0.0025]), { tint: steel });
  pipe(gb, [[0.002, 0.015, 0], [0.002, 0.08, 0], [-0.012, 0.14, 0]], (u) => 0.013 + 0.005 * u, 7, grip);
  return new THREE.Mesh(gb.build(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide }), "plain", { shade: 1 }));
}

export function boarding({ renderer, S, world, folk, kapal, group, hero, done, lost }) {
  const k = LANCARAN, f = shape(k), deck = decking(world, k, f), plank = gangplank(world, group), GZ = (k.gap[0] + k.gap[1]) / 2, part = (n) => hero().parts.find((p) => p[n])?.[n];
  deck.join();
  const men = MEN.map((o) => {
    const circle = { x: 0, z: 0, r: 0.24, y0: -1000, y1: -1000, person: true, mover: true };
    world.circles.push(circle);
    return { o, m: null, b: { x: 0, z: 0, y: -40, yaw: 0, name: say(o.name), tall: 1.55 }, circle, pose: null, puppet: null, move: null, v: 0, f: null };
  });
  let st = null, foe = null, mine = 0, hers = 0, t = 0, called = null, looted = false;
  const bring = () => called ??= (async () => {
    const { read } = part("fight");
    for (const n of men) {
      const [m, pose] = await Promise.all([loadHero(renderer, { dir: `people/${n.o.who}/` }), read("people/" + n.o.who)]);
      m.mats.cloth.color.setRGB(...n.o.cloth);
      m.mats.skin.color.multiply(new THREE.Color(...n.o.skin));
      for (const q of m.meshes) q.castShadow = false;
      m.group.visible = false;
      group.add(m.group);
      S.thin?.base.push(...m.see);
      Object.assign(n, { m, pose, puppet: puppet(m, pose.bones) });
      if (n.o.weapon) palmOf(m.bone).add(parang());
    }
  })();
  const post = (n, [x, z]) => {
    const { b } = foe, [u, v] = toWorld(b, x, z);
    Object.assign(n.b, { x: u, z: v, y: deckY(b, f, x, z), yaw: atan2(hero().x - u, hero().z - v) });
  };
  const start = async (o) => {
    foe = o;
    st = "pull";
    looted = false;
    const { b } = kapal, [u] = toLocal(o.b, b.x, b.z);
    hers = sign(u) || 1;
    const turned = abs(wrap(b.hd - o.b.hd)) > PI / 2, wide = f.half(GZ) + kapal.f.half(kapal.GZ) + GAP, [x, z] = toWorld(o.b, hers * wide, turned ? GZ + kapal.GZ : GZ - kapal.GZ), to = { x, z, hd: wrap(o.b.hd + (turned ? PI : 0)) };
    mine = turned ? hers : -hers;
    const ready = bring();
    kapal.ease(to, max(3.5, min(8, hypot(x - b.x, z - b.z) / 2.4 + abs(wrap(to.hd - b.hd)) * 1.6)), 0, async () => {
      Object.assign(b, { speed: 0, spin: 0, slip: 0 });
      await ready;
      if (st === "pull") land();
    });
  };
  const place = () => {
    const h = hero(), { b } = kapal, x = mine * max(0.3, kapal.f.half(kapal.GZ) - 1.05), [u, v] = toWorld(b, x, kapal.GZ), way = atan2(foe.b.x - b.x, foe.b.z - b.z);
    Object.assign(h, { x: u, z: v, feet: deckY(b, kapal.f, x, kapal.GZ), heading: way, turned: way, yaw: way + PI, pitch: -0.06 });
    h.safe = h.here();
    h.stale = 0;
    for (const n of men) post(n, n.o.at);
  };
  const land = () => {
    st = "fight";
    t = 0;
    kapal.free();
    place();
    const fight = part("fight");
    fight.home = place;
    for (const n of men) {
      fight.join(n, { hp: n.o.hp, full: n.o.hp, cd: n.o.cd, weapon: n.o.weapon ?? "fist", wary: n.o.wary ?? 0.1 });
    }
    kapal.hear("knock");
    folk.hail(men[2].b.name, say("Come over here, then! Let’s see you dance!"), 3, men[2].b);
  };
  const clear = () => {
    const fight = part("fight");
    if (fight) fight.dismiss(), fight.home = null;
    plank.lift();
    deck.settle(foe.b, false);
    st = null;
  };
  const aboard = () => {
    const h = hero(), [u, v] = toLocal(foe.b, h.x, h.z);
    return f.floorAt(u, v) !== -Infinity && abs(h.feet - deckY(foe.b, f, u, v)) < 1.2;
  };
  const leave = () => {
    const h = hero(), o = foe, { b } = kapal, away = [cos(o.b.hd) * -hers, sin(o.b.hd) * hers];
    clear();
    kapal.take(h);
    h.yaw = atan2(b.x - o.b.x, b.z - o.b.z);
    Object.assign(o, { st: "sink", sunk: 0, lean: 1, roll: hers });
    kapal.ease({ x: b.x + away[0] * 9, z: b.z + away[1] * 9, hd: b.hd }, 4, 0, () => {});
    done(o, looted);
  };
  return {
    men, bring, start,
    get on() {
      return st;
    },
    stop() {
      if (st) clear();
    },
    update(dt) {
      if (!st) return;
      const h = hero(), { b } = kapal;
      if (st === "pull") return;
      t += dt;
      deck.settle(foe.b, true);
      plank.lay(kapal.gate(b, mine), kapal.gate(foe.b, hers), kapal.yard.M.wood);
      if (h.away || hypot(h.x - foe.b.x, h.z - foe.b.z) > 70) {
        clear();
        return lost(foe);
      }
      if (st === "fade") {
        if (t > 0.5) leave(), h.glare?.(0, 700, true);
        return;
      }
      const up = men.filter((n) => n.f && !n.f.out), on = aboard();
      if (st === "fight") {
        for (const n of men) if (n.f && (n.b.y < foe.b.y - 1.6 || toLocal(foe.b, n.b.x, n.b.z)[1] > f.H)) post(n, n.o.at);
        if (up.some((n) => hypot(n.b.x - h.x, n.b.z - h.z) < 3.6) && !h.mode && !h.action && on) part("fight").engage();
        if (!up.length) st = "won", t = 0, kapal.cheering = 4, h.train?.("board", "strength", 1.2);
      }
      if (h.mode?.name === "helm") {
        clear();
        Object.assign(foe, { st: "sink", sunk: 0, lean: 1, roll: hers });
        return done(foe, false);
      }
      if (st === "won" && t > 1.2 && !h.mode && !h.action && (on || kapal.aboard())) h.offer = { text: say("Take her cargo and cast her loose"), label: "Take her cargo", first: true, go() {
        looted = true;
        st = "fade";
        t = 0;
        h.offer = null;
        h.glare?.(1, 380, true);
      } };
    }
  };
}
