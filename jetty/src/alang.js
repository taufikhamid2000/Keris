import { Vector3 } from "three";
import { facing } from "./hands.js";
import { loadHero } from "./hero.js";
import { ground } from "./land.js";
import { neighbour } from "./lockup.js";
import { COURSES } from "./race.js";
import { HOMES } from "./ride.js";
import { say } from "./words.js";
const { abs, hypot, max, min, PI } = Math, [HX, HZ] = HOMES.horse, { gates } = COURSES.horse;
export const AT = [-6.3, -32.2], PAY = 4, HOURS = [7, 19], FAR = 60, LANE = 20, CLOSE = 5;
const ASK = "He needs a run, and my knee won’t carry me. Once round Bunga Raya and back to me.", AGAIN = "You’ve had your 4 pitis today. But he never says no to a run.", GO = "Good. Bring him back to me when you’re done.", MINE = "Hey! He’s not yours to call!", LEAVE = "He has my leave!";
const BACK = { fast: "Faster than last time. Don’t tell the Sultan.", done: "Look at him, he’s happy. Thank you.", none: "Back already? No round, no pay." };

const gap = ([x, z], [a, b], [c, d]) => {
  const dx = c - a, dz = d - b, k = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
  return hypot(x - a - dx * k, z - b - dz * k);
};
export const strayed = (at) => gap(at, [HX, HZ], gates[0]) > LANE && gates.slice(1).every((g, i) => gap(at, gates[i], g) > FAR);

export async function loadAlang({ renderer, world, folk }) {
  const m = await loadHero(renderer, { dir: "people/steward/" }), [x, z] = AT, y = ground(x, z), eye = new Vector3();
  m.mats.cloth.color.setRGB(0.78, 0.6, 0.4);
  m.mats.skin.color.multiplyScalar(0.82);
  const p = neighbour(folk, m, { who: "alang", x, z, y, a: -PI / 2, name: "Pak Alang, the Sultan’s groom", lines: ["The grass is better down here than behind the palace.", "He hasn’t had a run for days. Look at him pull.", "He belongs to the Sultan. I only carry the water."] });
  world.circles.push(p.circle);
  let h = null, leave = null, paid = 0, fresh = true, riding = false, called = null, tame = true, asked = 0, asker = null;
  const part = (k) => h.parts.find((o) => o[k])?.[k], me = () => world.holder ?? "damak", tell = (line) => folk.hail(p.name, say(line), 3.4, p);
  const horse = () => {
    const o = part("herd")?.find((o) => o.name === "horse");
    return o?.steed ?? o ?? { x: HX, z: HZ };
  };
  const near = () => hypot(horse().x - x, horse().z - z) < CLOSE, mine = () => leave?.who === me();
  world.leave = mine;
  world.round = (better) => {
    if (mine()) leave.done = true, leave.fast ||= better;
  };
  const show = (on) => {
    p.gone = !on;
    Object.assign(p.circle, on ? { y0: y, y1: y + 1.6 } : { y0: -1000, y1: -1000 });
  };
  const seen = (cam) => {
    const d = hypot(h.x - x, h.z - z);
    if (d > 90) return false;
    eye.set(x, y + 0.9, z).project(cam);
    return d < 4 || eye.z < 1 && abs(eye.x) < 1.2 && abs(eye.y) < 1.5;
  };
  const refused = () => {
    const law = h.parts.find((o) => o.nav);
    if (law?.hunted || law?.level > 0) return "Not with the guards behind you.";
    if (part("hands")?.wary(p)) return "Not to you. I heard what she shouted.";
    return near() ? null : "Where is he? Bring him back first.";
  };
  const ask = () => {
    const no = refused();
    asked = no ? 0 : 14;
    asker = me();
    if (no) return tell(no);
    tell(paid === part("dock")?.day ? AGAIN : ASK);
  };
  const accept = () => {
    const no = refused();
    asked = 0;
    if (no || asker !== me()) return no ? tell(no) : ask();
    leave = { who: me(), done: false, fast: false };
    tell(GO);
  };
  const give = () => {
    const day = part("dock")?.day ?? 1, { done, fast } = leave;
    leave = null;
    tell(fast ? BACK.fast : done ? BACK.done : BACK.none);
    if (!done) return;
    h.done?.("horse");
    if (paid === day) return;
    paid = day;
    world.pitis = (world.pitis ?? 0) + PAY;
    h.heard?.push("coins");
    h.tell?.(say("You earned %1 pitis.").replace("%1", PAY), 3, true);
  };
  const stray = () => {
    leave = null;
    h.tell?.(me() === "wan" ? "Too far. Pak Alang won’t pay me for this." : "This isn’t the way. They’ll think I stole him.", 4);
  };
  return {
    groups: [m.group],
    see: m.see,
    alang: { person: p, at: AT, get leave() {
      return leave;
    }, get mine() {
      return mine();
    } },
    keep: () => ({ alang: { leave, paid } }),
    recall({ alang: s }) {
      leave = typeof s?.leave?.who === "string" ? { who: s.leave.who, done: !!s.leave.done, fast: !!s.leave.fast } : null;
      paid = Number.isFinite(s?.paid) ? s.paid : 0;
      fresh = true;
    },
    update(hero, cam, dt) {
      h = hero;
      const time = part("cycle")?.time ?? 12, on = !!leave || time >= HOURS[0] && time < HOURS[1];
      if (on === p.gone || fresh) if (fresh || !seen(cam)) show(on);
      fresh = false;
      const now = world.riding === "horse", come = part("herd")?.find((o) => o.name === "horse")?.come ?? null;
      if (!p.gone && (now && !riding || come && come !== called) && tame && !mine() && hypot(hero.x - x, hero.z - z) < 45) tell(MINE);
      else if (now && !riding && mine() && !p.gone && near()) tell(LEAVE);
      riding = now;
      called = come;
      tame = hypot(horse().x - HX, horse().z - HZ) < CLOSE;
      if (now && mine() && strayed([horse().x, horse().z])) stray();
      asked -= dt;
      if (p.gone || hero.mode || hero.action || hero.away || abs(hero.feet - y) > 1) return;
      const f = facing(hero, x, z), back = mine() && near();
      if (back ? f.d < CLOSE && leave.done || f.d < 2.4 && f.on > 0.6 : f.d < 2.4 && f.on > 0.6 && !mine()) {
        const yes = asked > 0 && asker === me(), label = back ? "Give the horse back" : yes ? "Take him for a run" : "Ask about the horse";
        hero.offer = { text: say(label), label, first: true, go: back ? give : yes ? accept : ask };
      }
    }
  };
}
