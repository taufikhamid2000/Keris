import { CREEP } from "./lockup.js";
import { UP } from "./parkour.js";
import { swing } from "./beams.js";
import { mix, ss } from "./sums.js";
import { say } from "./words.js";
const { abs, atan2, ceil, cos, hypot, max, min, sin } = Math, LOW = 0.7, REACH = 0.8, SECONDS = 1.3;

export const HOUSE = { x0: -16.5, x1: -9.9, z0: -45.8, z1: -40.2, y: 0.2, steps: [-10, -44, -42] };
export const WAYS = [
  { id: "board", name: "The loose board", at: [-12.9, -44.65], ends: [{ x: -12.9, z: -44.65, y: 0.2, low: true, text: "Push up the loose board" }, { x: -12.9, z: -43.95, y: 1.45, text: "Lift the loose board" }] },
  { id: "log", name: "The loose log", at: CREEP.out, ends: [{ x: CREEP.out[0], z: CREEP.out[1], y: 0.2, text: "Pull out the loose log" }, { x: CREEP.in[0], z: CREEP.in[1], y: 0.5, text: "Push out the loose log" }] },
  { id: "stake", name: "The loose stake", at: [-53.6, -174], ends: [{ x: -54.6, z: -174, y: 6.8, text: "Squeeze past the loose stake" }, { x: -52.6, z: -174, y: 6.8, text: "Squeeze past the loose stake" }] }
];
const off = (o, x, z) => max(o.x0 - x, x - o.x1, o.z0 - z, z - o.z1), step = 1 / 0.06;

const crawl = (p, gait) => {
  p.hero.act("climb", 0.62, null);
  const go = min(1, p.speed) * 0.35, { bone } = p.hero;
  if (go < 0.02) return;
  for (const [s, n] of [[1, "l"], [-1, "r"]]) {
    swing(p, bone["thigh_" + n], s * go * sin(gait));
    swing(p, bone["upperarm_" + n], -s * go * sin(gait));
  }
};

export const creep = () => {
  let fresh = true, been = false, gait = 0;
  return {
    name: "crouch",
    under: true,
    low: true,
    step(p, input, dt) {
      const a = p.around(dt), clear = () => !a.body(p.x, p.z, p.feet, undefined, UP), { x, z } = p;
      if (!fresh && (input.up || input.down) && clear()) return p.mode = null, 0;
      fresh = false;
      const fit = (u, v) => {
        const q = { x: u, z: v };
        for (let i = 0; i < 6; i++) {
          const y = a.floor(q.x, q.z, p.feet + 0.1);
          if (!(abs(y - p.feet) < UP)) return null;
          if (!a.hits(q.x, q.z, y, 0.2, LOW, q, 0.12, 0.3)) return { ...q, y };
        }
        return null;
      };
      const k = input.run ? 0.42 : 0.6, dx = input.dx * k, dz = input.dz * k, n = ceil(hypot(dx, dz) * step);
      if (n) p.heading = atan2(dx, dz);
      for (let i = 0; i < n; i++) {
        const q = fit(p.x + dx / n, p.z + dz / n) ?? fit(p.x + dx / n, p.z) ?? fit(p.x, p.z + dz / n);
        if (!q) break;
        Object.assign(p, { x: q.x, z: q.z, feet: q.y });
      }
      const out = off(HOUSE, p.x, p.z), d = hypot(p.x - x, p.z - z);
      been ||= out < 0;
      gait += d * 6;
      if (been && out > 0.3 && clear()) p.mode = null;
      return d;
    },
    pose: (p) => crawl(p, gait)
  };
};

const pass = (h, way, from, loose) => {
  const [a, b] = way.ends, y = [a, b].map((o) => h.floor(o.x, o.z, o.y + 0.3)), high = y[1] - y[0] > 0.8, start = { x: h.x, z: h.z, y: h.feet };
  let t = 0;
  return {
    name: "crouch",
    under: true,
    low: true,
    steady: true,
    step(p, input, dt) {
      t = min(1, t + dt / SECONDS);
      const k = from ? 1 - t : t, go = high ? ss(0.45, 1, k) : k, was = { x: p.x, z: p.z }, ease = 1 - ss(0, 0.2, t), one = way.ends[from], base = y[from];
      p.x = mix(a.x, b.x, go) + (start.x - one.x) * ease;
      p.z = mix(a.z, b.z, go) + (start.z - one.z) * ease;
      p.feet = mix(y[0], y[1], high ? ss(0.05, 0.6, k) : ss(0.35, 0.65, k)) + (start.y - base) * ease;
      if (!high) p.heading = atan2(b.x - a.x, b.z - a.z) + (from ? Math.PI : 0);
      loose?.(sin(t * Math.PI));
      if (t === 1) {
        p.stale = 0;
        p.mode = way.ends[1 - from].low ? creep() : null;
      }
      return hypot(p.x - was.x, p.z - was.z);
    },
    pose(p) {
      const k = from ? 1 - t : t, low = high ? 1 - ss(0.4, 1, k) : min(1, 5 * min(t, 1 - t));
      p.hero.act("climb", 1 - 0.38 * low, null);
    }
  };
};

export async function loadLorong({ world }) {
  const found = new Set();
  let h = null;
  const near = (o) => hypot(o.x - h.x, o.z - h.z) < REACH && abs(h.feet - o.y) < 0.6;
  const busy = (way) => way.id === "log" && h.parts.some((p) => p.thief?.state() === "jailed");
  const slip = (way, i) => {
    h.mode = pass(h, way, i, world.loose?.[way.id]);
    h.input = null;
    h.moves = [];
    h.heard?.push("haul");
    if (found.has(way.id)) return;
    found.add(way.id);
    h.arrive?.(way.name, 3);
  };
  const edge = () => {
    const d = off(HOUSE, h.x, h.z), [x, z0, z1] = HOUSE.steps, u = h.x + sin(h.heading) * 1.1, v = h.z + cos(h.heading) * 1.1;
    return d > 0 && d < 0.9 && abs(h.feet - HOUSE.y) < 0.5 && off(HOUSE, u, v) < 0 && !(h.x > x && h.z > z0 && h.z < z1);
  };
  return {
    groups: [],
    lorong: { found, slip },
    keep: () => ({ ways: [...found] }),
    recall({ ways }) {
      found.clear();
      for (const id of ways ?? []) if (WAYS.some((w) => w.id === id)) found.add(id);
    },
    enter: (hero, input) => h && !hero.moves.length && input.down && edge() ? creep() : null,
    update(hero) {
      h ??= hero;
      if (h.action || h.offer?.first && h.offer.label !== "Pick up" || h.mode && !(h.mode.low && !h.mode.steady)) return;
      if (h.mode?.sneak && h.mode.keen && edge()) return void (h.mode = creep());
      const crept = !!h.mode && !h.mode.sneak;
      for (const way of WAYS) for (const [i, o] of way.ends.entries()) if (!!o.low === crept && near(o) && !busy(way)) return void (h.offer = { text: say(o.text), label: "Open", go: () => slip(way, i) });
      if (!crept && !h.offer && edge()) h.offer = { text: say("Crawl under the house"), label: "Crouch", go: () => h.mode = creep() };
    }
  };
}
