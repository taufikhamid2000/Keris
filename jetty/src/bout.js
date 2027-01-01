import { armed, hear, rearm } from "./foes.js";
import { say } from "./words.js";
const { max } = Math;
const free = ({ h, world }) => !h.mode && !h.action && !h.sunk && !world.arrest && Number.isFinite(h.feet);
const mind = (s) => s.h.parts.find((p) => p.fit)?.fit;

export function enter(s) {
  const { h } = s;
  if (h.mode === s.mode) return true;
  if (!free(s)) return false;
  h.mode = s.mode;
  h.moves = [];
  h.input = null;
  s.act = s.next = s.dodge = s.hurt = s.down = null;
  s.chain = 0;
  s.idle = 0;
  s.opening = { x: h.x, z: h.z, feet: h.feet, heading: h.heading, yaw: h.yaw, health: max(0.75, h.health), calm: mind(s)?.calm ?? 1, foes: new Map() };
  return true;
}

export function leave(s) {
  const { h } = s;
  s.self.release();
  if (h.mode === s.mode) h.mode = null;
  s.act = s.next = s.dodge = s.hurt = s.opening = s.locked = null;
  s.guarding = false;
  s.power = 0;
  if (armed(s)) s.belt.draw(false);
}

export function again(s) {
  const { h } = s;
  if (!s.down || !s.opening) return;
  const { x, z, feet, heading, yaw, health, calm } = s.opening, m = mind(s);
  h.glare?.(1, 0, true);
  s.down = s.act = s.next = s.dodge = s.hurt = s.push = s.last = null;
  s.guarding = s.saved = false;
  s.chain = s.idle = s.power = 0;
  s.freeze = s.safe = 0;
  Object.assign(h, { x, z, feet, heading, turned: heading, yaw, health, energy: 1, spent: false, winded: 0, stale: 0 });
  if (m) m.slow && m.still(), m.calm = max(calm, 0.5);
  for (const [f, at] of s.opening.foes) if (s.foes.includes(f)) {
    rearm(f);
    Object.assign(f, { hp: f.full, down: false, out: false, on: true, st: "near", t: 0, cd: at.cd, taken: 0, held: false, trod: 0, done: false, steady: 0, vx: 0, vz: 0, pose: null });
    Object.assign(f.b, { x: at.x, y: at.y, z: at.z, yaw: at.yaw });
  }
  s.api.home?.();
  hear(s, "drawn");
  requestAnimationFrame(() => h.glare?.(0, 420, true));
}

export function ask(s) {
  const { h } = s;
  h.acts = [];
  if (s.down.t < 0.5 || s.down.sent || !s.down.f.friendly && !s.woken) return;
  h.offer = { text: say("Try again"), label: "Try again", first: true, go: () => again(s) };
  if (!s.down.f.friendly) h.acts.push({ label: "Give up", key: "K", go: () => (s.down.sent = true, h.fallen?.()) });
}
