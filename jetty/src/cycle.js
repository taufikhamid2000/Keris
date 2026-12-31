import { air, dawn, early, hour, mist } from "./hours.js";
import { keep, kept } from "./taste.js";

export const PERIODS = [[5, "morning", 1.5], [8, "day", 0], [16.5, "sunset", 1.5], [19, "evening", 0], [21, "night", 1]];
export const SPEEDS = [48, 24, 12, 0];
const HOLD = new Set(["sleep", "caught", "fight", "hand"]);

export function phase(time) {
  let i = PERIODS.findLastIndex(([at]) => at <= time);
  if (i < 0) i = PERIODS.length - 1;
  const [at, name, long] = PERIODS[i], since = (time - at + 24) % 24;
  return { i, name, from: since < long ? PERIODS.at(i - 1)[1] : null, part: since < long ? since / long : 1 };
}
export function clockwork(minutes = SPEEDS[0]) {
  let time = 19, mine = air.turn, due = null, ready = false, asked = false;
  const apply = ({ name, from, part }) => {
    hour(name, from, part);
    mine = air.turn;
  };
  const follow = () => {
    const now = phase(time), [at, , long] = PERIODS.find((p) => p[1] === air.to);
    if (air.from) time = at + long * air.part;
    else if (air.to !== (now.part < 0.5 ? now.from : now.name)) time = at + long;
    else apply(now);
    mine = air.turn;
    due = null;
  };
  return {
    minutes,
    get time() {
      return time;
    },
    set(to) {
      time = to;
      due = null;
      apply(phase(to));
    },
    get due() {
      return due;
    },
    step(dt, free = true) {
      if (mine !== air.turn) follow();
      if (due || !this.minutes || !(dt > 0)) return;
      const was = phase(time), next = (time + dt * 24 / (this.minutes * 60)) % 24, now = phase(next);
      if (was.name === "morning" && !asked) asked = true, dawn().then(() => ready = true);
      if (now.i !== was.i && !PERIODS[now.i][2]) {
        if (free && (now.name !== "day" || ready)) due = now;
        return;
      }
      time = next;
      if (now.from || was.from || now.i !== was.i) apply(now);
    },
    cross() {
      time = PERIODS[due.i][0];
      apply(due);
      due = null;
    }
  };
}

export async function loadCycle({ S, renderer }) {
  const cycle = clockwork(kept("day", SPEEDS, SPEEDS[0])), old = document.createElement("canvas"), g = old.getContext("2d");
  old.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0";
  renderer.domElement.after(old);
  cycle.faster = (way = 1) => keep("day", cycle.minutes = SPEEDS[(SPEEDS.indexOf(cycle.minutes) + way + SPEEDS.length) % SPEEDS.length]);
  S.drawnOver = () => {
    if (!cycle.due) return;
    const c = renderer.domElement;
    old.width = c.width;
    old.height = c.height;
    g.drawImage(c, 0, 0);
    old.style.transition = "none";
    old.style.opacity = 1;
    old.offsetWidth;
    old.style.transition = "opacity 2.5s";
    old.style.opacity = 0;
    cycle.cross();
  };
  return {
    cycle,
    update(hero, cam, dt) {
      cycle.step(dt, !HOLD.has(hero.mode?.name));
      mist(air.clear ? 0 : early(cycle.time), hero.sunk);
      if (cycle.minutes && air.to === "morning") S.far?.work(2);
    }
  };
}
