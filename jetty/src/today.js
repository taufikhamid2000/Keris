import { air } from "./hours.js";
import { completeBout, objective } from "./opening.js";
import { Vector3 } from "three";
import { SPOTS } from "./fish.js";
import { face } from "./icons.js";
import { JOBS } from "./kerja.js";
import { ISLES } from "./map.js";
import { keyName } from "./keys.js";
import { COURSES } from "./race.js";
import { RING as BALL } from "./raga.js";
import { GOODS, MARKETS } from "./trade.js";
import { say } from "./words.js";
const { abs, atan2, hypot, min, round } = Math;
const fill = (line, ...of) => of.reduce((s, v, i) => s.replace("%" + (i + 1), v), say(line));
const work = (act) => JOBS.find((o) => o.act === act).at;

export const TASKS = {
  fish: { label: "Catch a fish", line: "There is a rod at the jetty. Pull when the float goes under." },
  raga: { label: "Keep the rattan ball up ten times", line: "Two boys play in the kampung. Join them." },
  spar: { label: "Spar with Pak Damar", line: "He teaches silat in the kampung. Win or lose, it counts." },
  row: { label: "Row the sampan", line: "It is tied up at the jetty. Step in and row out a little way." },
  pound: { label: "Help pound the rice", line: "In Bunga Raya. They give you rice for it." },
  turn: { label: "Turn the drying fish", line: "By the racks in Hilir. They give you a fish for it." },
  plant: { label: "Help plant the rice", line: "In the rice fields. It pays 4 pitis." },
  chop: { label: "Split some firewood", line: "At the camp in the jungle. It pays 4 pitis." },
  horse: { label: "Take the Sultan’s horse for a run", line: "Ask Pak Alang, by the horse in the kampung. He is there from morning until evening. He pays 4 pitis a day." },
  ship: { label: "Finish the island race by ship", line: "Take the helm and sail to the start circle off Upeh." },
  cargo: { label: "Carry cargo for pay", line: "Ask the harbour master’s clerk at Upeh or Hilir, then sail it where he says." },
  hunt: { label: "Hunt sea robbers", line: "Ask the harbour master’s clerk at Upeh or Hilir. Beat them, then go back for the money." }
};
const PORT = { upeh: [-290.6, 8.6], hilir: [409.4, -11.9], muar: [1290, -122] };
const LAND = ["pound", "turn", "plant", "chop"];
export const FIRST = ["fish", "spar", "row"], FAR = 15;
export const daily = (day) => [
  ...["fish", "raga", "spar"].filter((_, i) => day < 2 || i !== day % 3), LAND[(day - 1) % 4], ...day < 2 ? [] : [day % 2 ? "horse" : "ship"], day % 2 ? "cargo" : "hunt"
];

export async function loadToday({ world }) {
  const box = document.createElement("div"), top = document.createElement("button"), nav = document.createElement("nav"), foot = document.createElement("p"), button = document.getElementById("list"), hud = document.createElement("div"), arrow = document.createElement("span"), text = document.createElement("span"), way = new Vector3();
  document.getElementById("today")?.remove();
  box.id = "today";
  box.append(top, nav, foot);
  hud.id = "task";
  hud.hidden = true;
  arrow.textContent = "↑";
  arrow.setAttribute("aria-hidden", "true");
  hud.append(arrow, text);
  (document.getElementById("tools") ?? document.body).append(hud);
  const edge = { x: 0, z: 0, hx: 0.05, hz: 2.6, a: 0, y0: -1000, y1: -1000 };
  world.boxes.push(edge);
  let h = null, day = 0, fresh = true, rowed = 0, last = null, done = new Set(), pick = null, on = false, at = 0, tick = 0, praise = 0;
  const part = (k) => h.parts.find((p) => p[k])?.[k], today = () => fresh ? FIRST : daily(day), ids = () => [...new Set([...today(), ...pick ? [pick] : []])];
  const nearest = (all) => all.filter(Boolean).sort((a, b) => hypot(a[0] - h.x, a[1] - h.z) - hypot(b[0] - h.x, b[1] - h.z))[0] ?? null;
  const clerk = () => nearest([PORT.upeh, PORT.hilir]);
  const aboard = (at, line) => {
    const k = part("kapal");
    return k?.sailing || !k ? { at, line } : { at: [k.b.x, k.b.z], line: say("Go back to your ship") };
  };
  const docked = (b) => abs(b.x + 2.05) < 0.6 && b.z > -3 && b.z < 9;
  const STEPS = {
    fish: () => {
      const { held } = part("hands") ?? {};
      return { at: nearest(SPOTS.map((s) => [s.x, s.z])), line: held && !held.kati ? say("Put down what you hold, then fish") : undefined };
    },
    row: () => {
      const b = part("boat");
      return h.mode?.name === "row" ? { line: say("Row out a little way") } : { at: b && [docked(b) ? -0.5 : b.x, b.z] };
    },
    raga: () => air.name === "night" ? { line: say("Come back in daylight to play sepak raga") } : { at: [BALL.x, BALL.z] },
    spar: () => {
      const b = part("fight")?.teacher.b;
      return { at: b && [b.x, b.z] };
    },
    horse: () => {
      const { at, mine, leave } = part("alang") ?? { at: COURSES.horse.gates[0] };
      if (!mine) return { at, line: say("Ask Pak Alang about the horse, by day") };
      if (leave.done) return { at, line: say("Take the horse back to Pak Alang") };
      return { at: part("race")?.next ?? COURSES.horse.gates[0] };
    },
    ship: () => aboard(COURSES.ship.gates[0]),
    cargo: () => {
      const { hold, fleet } = part("dock"), f = hold.freight[0];
      if (!f) return { at: clerk(), line: say("Ask the clerk for cargo") };
      return aboard(PORT[f.to] ?? nearest((fleet?.list ?? []).filter((o) => o.kind === f.to).map((o) => [o.b.x, o.b.z])), fill("Take the %1 to %2", say(GOODS[f.what].name).toLowerCase(), say(MARKETS[f.to].name)));
    },
    hunt: () => {
      const b = part("battle"), { hunt } = b;
      if (!hunt || !hunt.on && !hunt.done) return { at: clerk(), line: say("Ask the clerk for a hunt") };
      if (hunt.done) return { at: clerk(), line: say("Collect the reward") };
      return aboard(ISLES[hunt.isle].slice(0, 2), fill("Beat the robbers behind %1", say(b.isle(hunt))));
    }
  };
  const step = (id) => STEPS[id]?.() ?? { at: work(id) };
  const gone = (id) => id === "hunt" && !part("battle")?.hunt && part("dock")?.hunted;
  const draw = () => {
    const all = ids(), left = all.filter((id) => !done.has(id)).length;
    at = Math.max(0, Math.min(all.length - 1, at));
    top.innerHTML = `<b class="talkKey"></b><span>${say("Today’s list")}</span><em>${left ? `${all.length - left}/${all.length}` : "✓"}</em><i aria-hidden="true">${on ? "▴" : "▾"}</i>`;
    top.firstChild.textContent = h?.padded ? "Y" : say(keyName("KeyO"));
    top.setAttribute("aria-expanded", on);
    nav.hidden = foot.hidden = !on;
    nav.replaceChildren(...all.map((id, i) => {
      const b = document.createElement("button"), { at: to } = step(id), fin = done.has(id), lost = gone(id);
      b.append(Object.assign(document.createElement("span"), { textContent: say(TASKS[id].label) }), Object.assign(document.createElement("em"), { textContent: fin ? "✓" : lost ? say("Tomorrow") : id === pick ? say("Marked") : to ? round(hypot(to[0] - h.x, to[1] - h.z)) + "\u00a0m" : "" }));
      b.classList.toggle("sel", i === at);
      b.classList.toggle("picked", id === pick);
      b.disabled = fin || lost;
      b.onclick = () => (at = i, choose());
      b.onpointerenter = (e) => e.pointerType === "mouse" && (at = i, mark());
      return b;
    }));
    mark();
  };
  const mark = () => {
    [...nav.children].forEach((b, i) => b.classList.toggle("sel", i === at));
    const id = ids()[at];
    foot.textContent = !ids().some((o) => !done.has(o)) ? say("All done. New ones come every morning.") : done.has(id) ? say("Done for today.") : id ? id === "raga" && air.name === "night" ? step(id).line : say(TASKS[id].line) : "";
  };
  const choose = () => {
    const id = ids()[at];
    if (!id || done.has(id) || gone(id)) return;
    pick = id === pick ? null : id;
    if (pick) part("peta")?.clear();
    praise = tick = 0;
    draw();
    part("peta")?.show();
  };
  const fold = (to = !on) => {
    on = to;
    if (!on) return draw();
    h.tried.today = 1;
    button?.classList.remove("new");
    at = Math.max(0, pick ? ids().indexOf(pick) : ids().findIndex((id) => !done.has(id)));
    draw();
  };
  const move = (by) => {
    at = (at + by + ids().length) % ids().length;
    mark();
  };
  const open = () => h && day && part("peta")?.open(true);
  top.onclick = () => (top.blur(), fold());
  const finish = (id) => {
    if (id === "spar" && h) completeBout(h);
    if (!TASKS[id] || done.has(id) || !ids().includes(id)) return;
    done.add(id);
    if (pick === id) pick = null;
    praise = 6;
    text.textContent = "✓ " + say(TASKS[id].label);
    if (!today().every((o) => done.has(o))) return;
    text.textContent += " · " + say(fresh ? "Your list has more to do now." : "All done. New ones come every morning.");
    if (fresh) fresh = false, praise = 9, button?.classList.add("new");
  };
  if (button) face(button, "Today’s list"), button.onclick = () => (button.blur(), open());
  return {
    groups: [],
    today: { box, draw, fold, move, choose, open, finish, get on() {
      return on;
    }, get goal() {
      return pick ? step(pick).at : (h && objective(h, part("fight")?.teacher.b)?.at) ?? null;
    }, get pick() {
      return pick;
    }, get ids() {
      return ids();
    }, get done() {
      return done;
    } },
    keep: () => ({ opening: world.opening, today: { day, done: [...done], pick, fresh } }),
    recall({ today: s, opening }) {
      world.opening = opening;
      fresh = !!s?.fresh;
      if (!s) return;
      day = s.day || 0;
      done = new Set(s.done);
      pick = TASKS[s.pick] ? s.pick : null;
    },
    update(hero, cam, dt) {
      if (!h) h = hero, h.today = open, h.done = finish;
      const now = part("dock")?.day ?? 1;
      if (now !== day) {
        if (day) fresh = false;
        day = now;
        done = new Set();
        button?.classList.add("new");
      }
      if (h.mode?.name !== "row") rowed = 0, last = null;
      else {
        rowed += last ? min(2, hypot(h.x - last[0], h.z - last[1])) : 0;
        last = [h.x, h.z];
        if (rowed > FAR) finish("row");
      }
      praise -= dt;
      const b = part("boat"), stop = pick === "row" && !h.mode && !!b && docked(b);
      if (stop !== edge.y1 > 0) Object.assign(edge, { x: -1.08, z: b.z, y0: stop ? 0.1 : -1000, y1: stop ? 0.95 : -1000 });
      const map = part("peta"), own = map?.mark;
      if (own && hypot(own[0] - h.x, own[1] - h.z) < 7) map.clear(), praise = 4, text.textContent = "✓ " + say("You’re there");
      const mission = objective(h, part("fight")?.teacher.b);
      const herd = h.parts.find((p) => p.herd), to = map?.mark ?? (pick ? step(pick).at : mission?.at);
      if (h.mode?.name === "ride" && herd?.goTo && (herd.led || to)) h.acts.push(herd.led ? { label: "Take the reins", key: "H", go: () => herd.goTo(h, null) } : { label: "Let the horse find the way", key: "H", go: () => herd.goTo(h, to) });
      const goal = praise > 0 ? null : map?.mark ? { at: map.mark, line: say("Your mark") } : pick ? step(pick) : mission;
      hud.hidden = !(praise > 0 || goal);
      arrow.hidden = !goal?.at;
      if (!goal) return;
      if (goal.at) {
        cam.getWorldDirection(way);
        arrow.style.transform = `rotate(${atan2(way.x, way.z) - atan2(goal.at[0] - h.x, goal.at[1] - h.z)}rad)`;
      }
      if ((tick -= dt) > 0) return;
      tick = 0.3;
      text.textContent = (goal.line ?? say(TASKS[pick].label)) + (goal.at ? ` · ${round(hypot(goal.at[0] - h.x, goal.at[1] - h.z))}\u00a0m` : "");
    }
  };
}
