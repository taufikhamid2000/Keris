import { device } from "./hints.js";
import { icon } from "./icons.js";
import { bind, keyName, keyNames, usual } from "./keys.js";
import { panel } from "./panel.js";
import { choose, chosen } from "./profile.js";
import { forget, saved } from "./save.js";
import { keep, LOUD, prefer, SWIFT, taste, TEXT } from "./taste.js";
import { lettering } from "./text.js";
import { widen } from "./wide.js";
import { lang, say } from "./words.js";
const { max, min } = Math, $ = (id) => document.getElementById(id);

export const CONTROLS = {
  keys: [["KeyW KeyA KeyS KeyD", "Walk"], ["Mouse", "Look around"], ["ShiftLeft", "Run faster"], ["Space", "Jump, climb or dodge"], ["KeyE", "Do what it offers"], ["KeyC", "Crouch, let go or dive"], ["KeyX", "Talk to the person you look at"], ["CapsLock", "Walk slowly"], ["KeyF", "Throw, or raise the sail"], ["KeyQ", "Eat or drink"], ["KeyG", "Put down, or call the ancestor"], ["KeyR", "Steal"], ["KeyZ", "Draw or sheathe the keris"], ["KeyJ", "Strike, or fire the ship’s guns"], ["KeyL", "Block"], ["KeyB", "Lock on to a fighter"], ["KeyV", "Focus: slow everything down"], ["Tab", "Map"], ["KeyO", "Today’s list"], ["KeyT", "Whistle for the horse"], ["KeyM", "Sound on or off"], ["KeyU", "Hide the buttons"], ["KeyP", "Frames per second"], ["Escape", "Pause"]],
  pad: [["Left stick", "Walk"], ["Right stick", "Look around"], ["R2", "Run faster, or fire the ship’s guns"], ["L3", "Keep running until you stop"], ["A", "Jump, climb or dodge"], ["X", "Do what it offers"], ["B", "Crouch, let go or dive"], ["Y  RB  LB  ▲", "The other choices on the screen"], ["RB", "Block"], ["Y or RB", "Hit, when nothing else is offered"], ["L2", "Talk to the person you look at, or focus"], ["View", "Map"], ["R3", "Lock on to a fighter. On the map, mark the place under the cross"], ["◀", "Today’s list"], ["▼", "Whistle for the horse"], ["Menu", "Pause"]],
  touch: [["Drag on the left", "Walk"], ["Drag on the right", "Look around"], ["*Sprint", "Run faster"], ["*Jump", "Jump, or climb what is in front"], ["*Strike", "Strike"], ["*Dodge", "Dodge"], ["*Hit", "Hit"], ["*Talk", "Talk to the person you look at"], ["*Crouch", "Crouch"], ["*Block", "Block"], ["*Lock on", "Lock on to a fighter"], ["*Focus", "Focus: slow everything down"], ["*Dive", "Dive"], ["*Let go", "Let go"], ["*Draw the keris", "Draw or sheathe the keris"], ["*Raise the sails", "Raise the sails"], ["*Fire", "Fire the ship’s guns"], ["*Map", "Map"], ["Tap the map", "Mark a place on the map"], ["*Today’s list", "Today’s list"], ["*Whistle for the horse", "Whistle for the horse, on the map"]]
};
const WALK = [["KeyW", "Walk forward"], ["KeyS", "Walk back"], ["KeyA", "Walk left"], ["KeyD", "Walk right"]], OWN = [...WALK, ...CONTROLS.keys.filter(([k]) => !/ |Mouse|Escape/.test(k))];
export const CREDITS = [["Poly Haven", "Models, surfaces and skies"], ["MakeHuman", "Faces and bodies"], ["Microsoft Rocketbox", "Standing, walking and running. © 2020 Microsoft, MIT licence"], ["Marcellus and Source Sans 3", "Letters. SIL Open Font License 1.1"], ["three.js", "3D drawing. © three.js authors, MIT licence"], ["Old writings", "The coin, the sea laws, the harbour law and the poem quote real texts. The raja’s letter borrows a real opening. The rest were written for this game."]];
const turn = (list, v, way) => list[max(0, min(list.length - 1, list.indexOf(v) + way))];

export function loadMenu({ hero, world, pic, keeper, hints, stage = () => null, shot = () => null, redraw = () => null }) {
  const box = document.createElement("div"), gear = $("gear"), full = matchMedia("(display-mode: fullscreen)");
  box.id = "menu";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.innerHTML = '<div><h1></h1><p class="under"></p><div class="tabs"></div><dl hidden></dl><nav></nav><p></p></div>';
  document.body.append(box);
  const [head, under, tabs, table, nav, foot] = box.firstElementChild.children, TABS = ["Game", "Controls", "Sound", "Screen", "About"];
  let tab = 0;
  const flick = (by) => page === "settings" && (tab = (tab + by + TABS.length) % TABS.length, draw(0));
  let asking = null, told = "", page = "root", title = false, locked = false, from = [];
  const go = (to) => () => (from.push([page, list.at]), page = to, told = "", draw(0));
  const back = () => {
    if (asking) return asking = null, draw();
    if (!from.length) return title ? null : close();
    const [was, at] = from.pop();
    page = was;
    draw(at);
  };
  const restart = () => {
    keeper.stop();
    forget();
    sessionStorage.setItem("keris-play", "1");
    location.reload();
  };
  const quit = () => {
    keeper.save();
    if (window.keris?.quit) return window.keris.quit();
    window.close();
    setTimeout(() => location.reload(), 200);
  };
  const cycle = () => hero.parts.find((p) => p.cycle)?.cycle;
  const clock = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`;
  const dial = (key, all) => (w, round) => {
    const was = taste[key], to = turn(all, was, w);
    prefer(key, round && to === was ? all.at(w > 0 ? 0 : -1) : to);
    draw();
  }, sized = dial("text", TEXT), then = (f) => (...a) => (f(...a), draw());
  const fit = () => hero.parts.find((p) => p.fit)?.fit, shape = () => {
    const b = fit().me(), n = (k, v) => `${say(k)} ${Math.floor(v)}`;
    return [[n("Strength", b.strength), "Hits harder and takes blows better. Fight, climb, row or do heavy work."], [n("Stamina", b.stamina), "Runs further before tiring. Run, swim or play sepak raga."], [n("Focus", fit().mind.focus), "Slows a fight down for longer. Sit quietly, fish, or block at the last moment."], [n("Muscle", b.muscle), "Grows with strength, faster on a day he eats fish."], [n("Fat", b.fat), "Grows if he eats when full. Falls with exercise."]];
  };
  const yes = (v) => say(v ? "On" : "Off");
  addEventListener("keydown", (e) => {
    if (box.hidden || !asking || e.repeat) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.raw === "Escape") return back();
    const other = bind(asking, e.raw), row = OWN.find(([k]) => k === other && k !== asking);
    if (other) told = row ? say("%1 moved to %2.").replace("%1", say(row[1])).replace("%2", () => say(keyName(other))) : "", asking = null;
    else told = say("That key can’t be used. Press another.");
    draw();
  }, true);
  const screened = () => !!document.fullscreenElement;
  const PAGES = {
    root: () => title ? [
      { label: saved() ? "Continue" : "New game", go: close },
      saved() && { label: "New game", go: go("sure") },
      { label: "Settings", go: () => (tab = 0, go("settings")()) },
      window.keris?.quit && { label: "Quit", go: quit }
    ] : [
      { label: "Back to the game", go: close },
      !hero.away && hero.today && { label: "Today’s list", go: () => (close(), hero.today()) },
      fit() && { label: "Body", go: go("body") },
      { label: "Settings", go: () => (tab = 0, go("settings")()) },
      { label: "Save and quit", go: quit }
    ],
    sure: () => [{ label: "Keep my game", go: back }, { label: "Delete it and start again", go: restart }],
    settings: () => {
      const g = chosen(), c = cycle();
      return [...[
        [
          { label: "Language", value: lang === "ms" ? "Bahasa Melayu" : "English", turn: () => {
          keep("lang", lang === "ms" ? "en" : "ms");
          keeper.save();
          if (!title) sessionStorage.setItem("keris-play", "1");
          location.reload();
        } },
          { label: "Hints", value: yes(taste.hints), turn: then(() => (prefer("hints", 1 - taste.hints), taste.hints && hints?.again())) },
          c && { label: "A full day", value: c.minutes ? say("%1 minutes").replace("%1", c.minutes) : say("Time stands still"), turn: then((w) => c.faster(w)) },
          { label: "View in 2026", value: say(taste.follow ? "Third person" : "First person"), turn: then(() => prefer("follow", 1 - taste.follow)) },
          { label: "Lose fitness after days without exercise", value: yes(taste.fades), turn: then(() => prefer("fades", 1 - taste.fades)) },
        ], [
          { label: "See the controls", go: go("controls") },
          device(hero) !== "touch" && { label: "Change keys", go: go("keys") },
          { label: "Look speed", value: taste.swift + "%", turn: dial("swift", SWIFT) },
          { label: "Invert look", value: yes(taste.flip), turn: then(() => prefer("flip", 1 - taste.flip)) },
          { label: "Buttons to hold", value: say(taste.tap ? "Tap on, tap off" : "Hold"), turn: then(() => prefer("tap", 1 - taste.tap)) },
          device(hero) !== "keys" && { label: "Vibration", value: yes(taste.buzz), turn: then(() => prefer("buzz", 1 - taste.buzz)) },
        ], [
          { label: "Sound", value: taste.loud ? taste.loud + "%" : say("Off"), turn: dial("loud", LOUD) },
          { label: "Background sound", value: taste.around ? taste.around + "%" : say("Off"), turn: dial("around", LOUD) },
          { label: "Sound captions", value: yes(taste.captions), turn: then(() => prefer("captions", 1 - taste.captions)) },
        ], [
          { label: "Text size", value: say({ 100: "Normal", 120: "Large", 140: "Larger" }[taste.text]), turn: (...a) => (sized(...a), lettering()) },
          { label: "Camera shake", value: yes(taste.shake), turn: then(() => prefer("shake", 1 - taste.shake)) },
          { label: "Graphics", value: say(g.name) + (g.auto ? ` (${say("Auto")})` : ""), turn: then((w) => choose(w)) },
          pic && { label: "Picture", value: say(pic.name), turn: then((w) => pic.next(w)) },
          document.fullscreenEnabled && (screened() || !full.matches) && { label: "Full screen", value: yes(screened()), turn: () => (screened() ? document.exitFullscreen() : widen())?.catch?.(() => null) },
        ], [
          { label: "Credits", go: go("credits") },
          !$("get").hidden && { label: "Install the game", go: () => $("get").click() },
          !window.keris && { label: "Older game: the market", go: () => location.href = "market/" }
        ]
      ][tab], { label: "Back", go: back }];
    },
    keys: () => [
      ...OWN.map(([k, label]) => ({ label, value: say(asking === k ? "Press a key" : keyName(k)), go: () => (asking = k, told = "", draw()) })),
      { label: "Put the usual keys back", go: () => (usual(), asking = null, told = "", draw()) },
      { label: "Back", go: () => (asking = null, back()) }
    ],
    controls: () => [{ label: "Back", go: back }],
    body: () => [{ label: "Back", go: back }],
    credits: () => [{ label: "Back", go: back }]
  };
  const HEADS = { settings: "Settings", keys: "Change keys", controls: "Controls", credits: "Credits", body: "Body", sure: "Start again?" };
  const draw = (at) => {
    const c = cycle();
    under.textContent = title && page === "root" ? say(saved() ? "Your story goes on" : "One blade. Five hundred years.") : "";
    tabs.replaceChildren(...page === "settings" ? [hero.padded && "LB", ...TABS, hero.padded && "RB"].filter(Boolean).map((t) => {
      const i = TABS.indexOf(t), b = document.createElement(i < 0 ? "b" : "button");
      b.textContent = i < 0 ? t : say(t);
      if (i >= 0) b.classList.toggle("on", i === tab), b.onclick = () => (tab = i, draw(0));
      return b;
    }) : []);
    box.ariaLabel = head.textContent = page === "root" ? title ? "KERIS" : say("Paused") : say(HEADS[page]);
    box.className = [title && "title", page].filter(Boolean).join(" ");
    const lines = page === "controls" ? CONTROLS[device(hero)] : page === "credits" ? CREDITS : page === "body" ? shape() : null;
    table.hidden = !lines;
    if (lines) table.replaceChildren(...lines.flatMap(([k, v]) => {
      const a = document.createElement("dt"), b = document.createElement("dd"), pic = k[0] === "*" && icon(k.slice(1));
      if (pic) a.innerHTML = pic.svg;
      else a.textContent = say(lines === CONTROLS.keys ? keyNames(k) : k);
      b.textContent = say(v);
      return [a, b];
    }));
    list.fill(PAGES[page](), at);
    [...nav.children].forEach((b, i) => b.style.setProperty("--i", i));
    foot.textContent = page === "keys" ? told || say(asking ? "Press the new key. Esc cancels." : "Choose an action, then press its new key.") : page === "settings" && tab === 3 ? chosen().later ? say("The new graphics start the next time you open the game.") : "" : page === "sure" ? say("Your saved game will be deleted. Your settings stay.") : page === "root" && !title ? `${hero.away ? say("Kuala Lumpur, 2026") : `${say("Melaka, 1511")} · ${clock(c?.time ?? 19)} · ${world.pitis ?? 0} pitis`}` : "";
  };
  const list = panel({ nav, hero, on: () => !box.hidden, back, start: () => title || close(), seen: () => draw(), scrolls: () => !table.hidden && box.firstElementChild, side: flick });
  const open = (first = false) => {
    if (world.halt || world.paper) return;
    title = first === true;
    world.halt = true;
    page = "root";
    asking = null;
    from = [];
    hero.drop();
    locked = !!document.pointerLockElement;
    document.exitPointerLock?.();
    if (!title && keeper.save()) shot();
    box.hidden = false;
    document.body.classList.add("halt");
    if (title) world.live = stage(true);
    draw(0);
    box.classList.toggle("fresh", title);
    list.wake();
  };
  const close = () => {
    if (box.hidden) return;
    if (title) {
      stage(false);
      world.live = false;
      const veil = box.cloneNode(true);
      veil.id = "menu";
      veil.classList.remove("fresh");
      document.body.append(veil);
      requestAnimationFrame(() => veil.classList.add("leaving"));
      setTimeout(() => veil.remove(), 450);
    }
    title = world.halt = false;
    box.hidden = true;
    document.body.classList.remove("halt");
    hero.drop();
    document.activeElement?.blur?.();
    if (locked) hero.canvas?.requestPointerLock?.()?.catch?.(() => null);
  };
  gear.onclick = () => (gear.blur(), open());
  gear.setAttribute("aria-label", say("Pause"));
  hero.pause = open;
  lettering();
  addEventListener("keydown", (e) => e.code === "Escape" && !e.repeat && !e.defaultPrevented && !document.fullscreenElement?.matches("video") && open());
  let had = false;
  document.addEventListener("pointerlockchange", () => {
    const has = !!document.pointerLockElement;
    if (had && !has && !world.paper) open();
    had = has;
  });
  for (const e of ["fullscreenchange", "resize"]) (e === "resize" ? window : document).addEventListener(e, () => world.halt && !world.live && (box.hidden || draw(), redraw()));
  return { open, close, get on() {
    return !!world.halt;
  } };
}
