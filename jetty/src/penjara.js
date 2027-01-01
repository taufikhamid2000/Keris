import { BOUND, FELL, frame, puppet } from "./tackle.js";
import { LOCKUP } from "./lockup.js";
import { say } from "./words.js";
import { wrap } from "./sums.js";
const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const GRAB = 1.15, LIE = 0.95, HOLD = 1.9, RISEN = 1.15, STAND = 1.9, PULLS = 4;
export const DOWN = GRAB + LIE, UP = DOWN + HOLD, RISE = UP + RISEN, END = RISE + STAND;
export const fineOf = (level) => level > 2 ? 20 : 10;
const SCOLD = {
  throw: ["Stones? At the Sultan’s men? Face down!", "Throwing things like a child. Let’s see how you like a cell."],
  theft: ["Stealing in an open market! Have you no shame?", "You’ll give that back, and then you’ll sit and think."],
  horse: ["That horse is worth more than you are. Stay down!"],
  throne: ["Nobody runs at that throne. Nobody!"],
  roof: ["The Sultan’s roof is not your playground!"],
  shove: ["Shoving, running, making us sweat. Stay down!"],
  blame: ["You raised your hand in the Sultan’s port. Stay down!", "All this running, and where did it get you?"],
  escape: ["Out through the wall, like a rat! Not this time."]
};
const LEAD = ["On your feet. It’s the lock-up for you.", "Up. The Temenggung’s cell is waiting."];

export function arrest({ world, folk, guards, black, rest, calm, trouble }) {
  let self = null, g = null, t = 0, pulls = 0, quick = false, told = 0, moved = false, level = 2, crime = "blame", jail = null, n = 0, wait = 0, safe = 0;
  const who = say("Palace guard"), part = (h, k) => h.parts.find((p) => p[k])?.[k];
  const tell = (list, seconds) => g && folk.hail(who, say(list[n++ % list.length]), seconds, g);
  const near = (h) => guards.list.reduce((a, b) => hypot(a.x - h.x, a.z - h.z) < hypot(b.x - h.x, b.z - h.z) ? a : b);
  const pull = (h) => {
    if (t > GRAB || quick) return;
    pulls++;
    h.heard?.push("swing");
    h.energy = max(0, h.energy - 0.05);
  };
  const lockUp = (h) => {
    const [x, y, z] = LOCKUP.cell, { hands } = h.parts.find((p) => p.hands) ?? {};
    if (crime === "theft" && hands?.held) hands.lose();
    Object.assign(h, { x, z, feet: y, yaw: PI / 2, pitch: -0.05, heading: -PI / 2, turned: -PI / 2, mode: null, action: null, energy: 1 });
    jail = { fine: fineOf(level), out: 0 };
    world.trust = max(0, (world.trust || 0) - 1);
    calm();
    guards.list.forEach((o) => guards.place(o, h));
    folk.hail(LOCKUP.officer.name, say("Sit there and think about it. Pay the fine, or wait for morning."), 4.5, LOCKUP.officer);
  };
  const release = (h, line) => {
    const [x, z] = LOCKUP.door;
    Object.assign(h, { x, z, feet: h.floor(x, z, LOCKUP.y + 0.6), yaw: PI / 2, heading: -PI / 2, turned: -PI / 2, mode: null });
    jail = null;
    calm();
    folk.hail(LOCKUP.officer.name, say(line), 3.5, LOCKUP.officer);
  };
  const mode = {
    name: "caught",
    low: true,
    steady: true,
    step(h, input, dt) {
      t += dt;
      const a = atan2(g.x - h.x, g.z - h.z), d = hypot(g.x - h.x, g.z - h.z), want = t < DOWN ? 0.5 : 1.05;
      g.hold = 0.3;
      if (!quick && d > 0.01) g.x += (h.x + sin(a) * want - g.x) * min(1, dt * 7), g.z += (h.z + cos(a) * want - g.z) * min(1, dt * 7);
      if (input.up || input.down) pull(h);
      if (t < GRAB && pulls >= PULLS && h.energy > 0.05) return free(h), 0;
      if (t < GRAB) h.heading += wrap(a + PI - h.heading) * min(1, dt * 12);
      const at = (when, k) => told < k && t > when ? (told = k, true) : false;
      if (!quick) {
        if (at(GRAB, 1)) h.heard?.push("leap");
        if (at(DOWN, 2)) tell(SCOLD[crime] ?? SCOLD.blame, HOLD + 0.8);
        if (at(UP, 3)) tell(LEAD, 2.6);
        if (t > DOWN && t < UP || t > RISE) g.pointing = 0.3;
      }
      const end = quick ? 1.1 : END;
      black.style.opacity = +(t > end && t < end + 1.2);
      if (t > end + 0.5 && !moved) moved = true, lockUp(h);
      return 0;
    },
    pose(h, dt) {
      self?.release();
      h.hero.move(0, dt);
      h.hero.group.updateMatrixWorld(true);
      if (quick || !self) return;
      if (t < GRAB) return self.lay({ hip: [0.84 + 0.02 * sin(t * 23), -0.03, 0.03 * sin(t * 17)], lean: 12, bend: 8, head: 6, turn: 9 * sin(t * 13), l: [0.16, 0.07, 0.1, 0], r: [-0.16, 0.07, -0.12, 0], L: [0.3, 1.05, 0.28 + 0.06 * sin(t * 19)], R: [-0.3, 1.0, 0.3 - 0.06 * sin(t * 19)] }, min(1, t / 0.15));
      const u = t - GRAB;
      self.lay(frame(FELL, u < LIE ? u : t < UP ? LIE + 0.02 * sin(t * 5) : min(2.1, LIE + t - UP)));
      if (t > RISE) self.release(), h.hero.group.updateMatrixWorld(true), self.lay({ hip: [0.85, 0], lean: 10, bend: 10, head: 26 + 3 * sin(t * 3), l: [0.1, 0.07, 0.04, 0], r: [-0.1, 0.07, -0.06, 0], ...{ L: BOUND.L, R: BOUND.R } });
    }
  };
  const free = (h) => {
    self?.release();
    h.mode = null;
    safe = 1.4;
    for (const o of guards.list) if (hypot(o.x - h.x, o.z - h.z) < 2.4) {
      const d = hypot(o.x - h.x, o.z - h.z) || 1;
      o.hold = 1.1;
      o.x += (o.x - h.x) / d * 0.45;
      o.z += (o.z - h.z) / d * 0.45;
    }
    h.heard?.push("hit");
    h.tell?.("I’m loose! Fight or run!", 2.4);
    h.strike?.();
  };
  const prison = (h, dt) => {
    const [x, , z] = LOCKUP.cell, inside = abs(h.x - x) < 1.25 && abs(h.z - z) < 1.45;
    if (wait) {
      wait += dt;
      h.acts = [];
      h.offer = null;
      black.style.opacity = +(wait < 1.9);
      if (wait > 1 && !jail?.slept) {
        jail.slept = true;
        part(h, "cycle")?.set(23.9);
        if (h.parts.some((p) => p.hands)) part(h, "hands").stock?.();
        h.energy = h.health = 1;
      }
      if (wait > 1.4) part(h, "cycle")?.set(7), wait = 0, release(h, "Morning. Go home, and behave yourself.");
      return;
    }
    if (inside) {
      jail.out = 0;
      return;
    }
    if (!jail.out) h.tell?.("I’m out. They’ll notice soon.", 3);
    if ((jail.out += dt) < 7) return;
    jail = null;
    folk.hail(LOCKUP.officer.name, say("The cell is empty! Find him!"), 3, LOCKUP.officer);
    trouble(2, "escape");
  };
  const choices = (h) => {
    const [x, , z] = LOCKUP.cell;
    if (!jail || wait || h.mode || h.action || abs(h.x - x) > 1.25 || abs(h.z - z) > 1.45) return;
    h.acts.push({ label: `${say("Pay the fine")} · ${jail.fine} pitis`, key: "B", go() {
      if ((world.pitis ?? 0) < jail.fine) return void h.tell?.(say("The fine is %1 pitis. I don’t have that much.").replace("%1", jail.fine), 3.5, true);
      world.pitis -= jail.fine;
      h.heard?.push("coins");
      release(h, "Paid and written down. Keep your hands to yourself.");
    } }, { label: "Wait until morning", key: "N", go: () => wait = 0.01 });
  };
  return {
    mode, choices,
    get jailed() {
      return !!jail;
    },
    set jailed(o) {
      jail = o ? { fine: 10, out: 0, ...o } : null;
    },
    get safe() {
      return safe > 0;
    },
    keep: () => jail ? { jail: { fine: jail.fine } } : {},
    seize(h, stars, why) {
      self ??= rest && h.hero?.bone ? puppet(h.hero, rest.bones) : null;
      quick = h.mode?.name === "row" || h.mode?.name === "swim" || h.mode?.name === "ride";
      if (h.mode?.name === "row") h.hero.mixer.stopAllAction();
      level = stars;
      crime = why;
      g = near(h);
      Object.assign(h, { mode, moves: [], elapsed: 0, action: null, input: null, buffer: 0, offer: null });
      t = pulls = told = 0;
      moved = false;
      folk.hail(who, say("Got you!"), 1.2, g);
    },
    step(h, dt) {
      safe -= dt;
      if (h.mode === mode) {
        h.acts = [];
        h.offer = !quick && t < GRAB ? { text: say("Break free! Press again and again"), label: "Break free", first: true, tip: true, go: () => pull(h) } : null;
      } else {
        if (!wait && black.style.opacity > 0) black.style.opacity = 0;
        if (jail) prison(h, dt);
      }
    }
  };
}

export async function loadPenjara() {
  return { groups: [], update: (h) => h.parts.find((p) => p.prison)?.late(h) };
}
