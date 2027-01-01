import { icon } from "./icons.js";
import { keyNames } from "./keys.js";
import { keep, read, taste } from "./taste.js";
import { say } from "./words.js";
const key = (k) => `<b>${say(k)}</b>`, cap = (codes) => key(keyNames(codes)), face = (name) => icon(name)?.svg ?? "";
const on = (h, name) => h.mode?.name === name, out = (h) => !h.away;

const HINTS = [
  { id: "look", at: (h) => !h.mode || h.away, done: (h) => h.tried.look > 0.7, line: "to look around", with: { keys: () => key("Mouse"), pad: () => key("Right stick"), touch: () => key("Drag on the right") } },
  { id: "go", at: (h) => !h.mode || h.away, done: (h) => h.tried.go > 1.2, line: "to walk", with: { keys: () => cap("KeyW KeyA KeyS KeyD"), pad: () => key("Left stick"), touch: () => key("Drag on the left") } },
  { id: "today", at: (h) => out(h) && !h.mode, done: (h) => h.tried.today > 0, line: "to see what you can do today", with: { keys: () => cap("KeyO"), pad: () => key("◀"), touch: () => face("Today’s list") } },
  { id: "act", at: (h) => !!h.offer, done: (h) => h.tried.act > 0, line: "to do what it says", with: { keys: () => cap("KeyE"), pad: () => key("X"), touch: () => key("Tap the gold button") } },
  { id: "sprint", at: (h) => out(h) && !h.mode && h.tried.go > 4, done: (h) => h.tried.sprint > 0.6, line: "to run faster", with: { keys: () => cap("ShiftLeft"), pad: () => key("R2, or click L3"), touch: () => face("Sprint") } },
  { id: "up", at: (h) => out(h) && !h.mode && h.tried.go > 9, done: (h) => h.tried.up > 0, line: "to jump, or to climb a wall in front of you", with: { keys: () => cap("Space"), pad: () => key("A"), touch: () => face("Jump") } },
  { id: "strike", at: (h) => on(h, "fight"), done: (h) => h.tried.hits > 2, line: "to strike. Dodge or block when he swings.", with: { keys: () => cap("KeyJ"), pad: () => key("Y"), touch: () => face("Strike") } },
  { id: "sail", at: (h) => (on(h, "row") || on(h, "helm")) && !h.sailing, done: (h) => h.tried.sail > 0, line: "to raise the sail and let the wind work", with: { keys: () => cap("KeyF"), pad: () => key("Y"), touch: () => face("Raise the sail") } },
  { id: "helm", at: (h) => on(h, "helm"), done: (h) => h.tried.steer > 3, line: "to steer her, and to call for the oars", with: { keys: () => cap("KeyW KeyA KeyS KeyD"), pad: () => key("Left stick"), touch: () => key("Drag on the left") } },
  { id: "wind", at: (h) => on(h, "helm") && h.sailing !== 0, done: (h) => h.tried.wind > 25, line: "The dial shows the wind. Keep it at her side or her back, never ahead.", with: {} },
  { id: "guns", at: (h) => on(h, "helm") && h.hunted, done: (h) => (h.tried.fired ?? 0) > 1, line: "to fire. Look left or right to aim the guns on that side.", with: { keys: () => cap("KeyJ"), pad: () => key("R2"), touch: () => face("Fire") } },
  { id: "calm", at: (h) => on(h, "fight") && h.tried.hits > 5, done: (h) => h.slow < 1, line: "to focus and slow the fight down", with: { keys: () => cap("KeyV"), pad: () => key("L2"), touch: () => face("Focus") } },
  { id: "dive", at: (h) => on(h, "swim"), done: (h) => on(h, "swim") && h.tried.down > h.tried.dry, line: "to dive under", with: { keys: () => cap("KeyC"), pad: () => key("B"), touch: () => face("Dive") } },
  { id: "tired", at: (h) => h.spent, done: (h) => h.fed, line: "You are out of breath. Slow down, or eat and drink.", with: {} },
  { id: "talk", at: (h) => out(h) && !h.mode && h.acts?.some((a) => a.who), done: (h) => h.tried.talk > 0, line: "to talk to the person you look at", with: { keys: () => cap("KeyX"), pad: () => key("L2"), touch: () => face("Talk") } },
  { id: "crouch", at: (h) => out(h) && !h.mode && h.tried.go > 40, done: (h) => h.tried.sneak > 0, line: "to crouch. Guards see you from less far.", with: { keys: () => cap("KeyC"), pad: () => key("B"), touch: () => face("Crouch") } },
  { id: "map", at: (h) => out(h) && !h.mode && h.tried.go > 22, done: (h) => h.tried.map > 0, line: "to open the map", with: { keys: () => cap("Tab"), pad: () => key("View"), touch: () => face("Map") } },
  { id: "whistle", at: (h) => out(h) && !h.mode && h.tried.rode > 3 && h.tried.go > 30, done: (h) => h.tried.whistle > 0, line: "to call the horse to you", with: { keys: () => cap("KeyT"), pad: () => key("▼"), touch: () => face("Map") }, also: { touch: "then the horse button, to call the horse to you" } },
  { id: "home", at: (h) => out(h) && !h.mode && h.tried.go > 60, done: (h) => h.tried.home > 0, line: "To go back to 2026, take up the keris in your house in the kampung. The map shows it.", with: {} }
];
export const device = (h) => h.padded ? "pad" : matchMedia("(pointer:coarse)").matches ? "touch" : "keys";
const SHOW = 11, REST = 5, TIMES = 2;

export function hints(h, all = HINTS) {
  const box = document.createElement("div"), done = new Set((read("hinted") ?? "").split(",").filter(Boolean)), seen = {};
  box.id = "hint";
  box.setAttribute("role", "status");
  document.body.append(box);
  let now = null, t = 0, rest = 2, was = "";
  Object.assign(h.tried, { hits: 0, dry: 0, rode: 0, home: 0 });
  const finish = (o) => {
    done.add(o.id);
    keep("hinted", [...done].join(","));
  };
  return {
    get now() {
      return now?.id ?? null;
    },
    again() {
      done.clear();
      for (const k in seen) delete seen[k];
      keep("hinted", null);
    },
    step(dt) {
      if (h.mode?.name === "ride") h.tried.rode += dt;
      if (h.mode?.name !== "swim") h.tried.dry = h.tried.down;
      for (const o of all) if (!done.has(o.id) && o.done(h)) finish(o);
      if (now) {
        t += dt;
        const over = t > SHOW;
        if (over && (seen[now.id] = (seen[now.id] ?? 0) + 1) >= TIMES) finish(now);
        if (over || done.has(now.id) && t > 0.6 || !taste.hints || now.id !== "go" && !now.at(h) && t > 1) now = null, rest = over ? REST * 3 : REST;
      } else if ((rest -= dt) < 0 && taste.hints) {
        now = all.find((o) => !done.has(o.id) && o.at(h)) ?? null;
        t = 0;
        rest = 0.4;
      }
      const by = device(h), html = now ? `${now.with[by]?.() ?? ""}<span>${say(now.also?.[by] ?? now.line)}</span>` : "";
      if (html && html !== was) box.innerHTML = was = html;
      box.classList.toggle("on", !!html);
    }
  };
}
