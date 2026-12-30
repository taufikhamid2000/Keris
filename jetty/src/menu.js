import { device } from "./hints.js";
import { icon } from "./icons.js";
import { choose, chosen } from "./profile.js";
import { forget, saved } from "./save.js";
import { keep, LOUD, prefer, SWIFT, taste } from "./taste.js";
import { widen } from "./wide.js";
import { lang, say } from "./words.js";
const { abs, max, min } = Math, $ = (id) => document.getElementById(id);

export const CONTROLS = {
  keys: [["W A S D", "Walk"], ["Mouse", "Look around"], ["Shift", "Run faster"], ["Space", "Jump, climb or dodge"], ["E", "Do what it offers"], ["C", "Crouch, let go or dive"], ["Caps Lock", "Walk slowly"], ["F", "Throw"], ["Q", "Eat or drink"], ["G", "Put down"], ["R", "Steal"], ["Z", "Draw or sheathe the keris"], ["J", "Strike"], ["L", "Block"], ["Tab", "Map"], ["T", "Whistle for the horse"], ["K", "Wake in 2026"], ["M", "Sound on or off"], ["U", "Hide the buttons"], ["P", "Frames per second"], ["Esc", "Pause"]],
  pad: [["Left stick", "Walk"], ["Right stick", "Look around"], ["R2", "Run faster"], ["A", "Jump, climb or dodge"], ["X", "Do what it offers"], ["B", "Crouch, let go or dive"], ["Y  RB  LB  ▲", "The other choices on the screen"], ["RB", "Block"], ["View", "Map"], ["▼", "Whistle for the horse"], ["◀", "Wake in 2026"], ["Menu", "Pause"]],
  touch: [["Drag on the left", "Walk"], ["Drag on the right", "Look around"], ["*Sprint", "Run faster"], ["*Jump", "Jump, or climb what is in front"], ["*Strike", "Strike"], ["*Dodge", "Dodge"], ["*Block", "Block"], ["*Dive", "Dive"], ["*Let go", "Let go"], ["*Draw the keris", "Draw or sheathe the keris"], ["*Map", "Map"], ["*Whistle for the horse", "Whistle for the horse, on the map"], ["2026", "Wake in 2026"]]
};
const turn = (list, v, way) => list[max(0, min(list.length - 1, list.indexOf(v) + way))];

export function loadMenu({ hero, world, pic, keeper, hints, redraw = () => null }) {
  const box = document.createElement("div"), gear = $("gear"), full = matchMedia("(display-mode: fullscreen)");
  box.id = "menu";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.innerHTML = "<div><h1></h1><nav></nav><p></p></div>";
  document.body.append(box);
  const [head, nav, foot] = box.firstElementChild.children;
  let page = "root", title = false, at = 0, rows = [], held = [], push = 0, locked = false, from = [];
  const go = (to) => () => (from.push([page, at]), page = to, at = 0, draw());
  const back = () => {
    if (!from.length) return title ? null : close();
    [page, at] = from.pop();
    draw();
  };
  const restart = () => {
    keeper.stop();
    forget();
    sessionStorage.setItem("keris-play", "1");
    location.reload();
  };
  const cycle = () => hero.parts.find((p) => p.cycle)?.cycle;
  const clock = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`;
  const yes = (v) => say(v ? "On" : "Off");
  const screened = () => !!document.fullscreenElement;
  const PAGES = {
    root: () => [
      { label: title ? saved() ? "Continue" : "Play" : "Back to the game", go: close },
      title && saved() && { label: "New game", go: go("sure") },
      { label: "Settings", go: go("settings") },
      { label: "Controls", go: go("controls") },
      !title && !hero.away && { label: "Wake in 2026", go: () => (close(), hero.home?.()) },
      !title && saved() && { label: "New game", go: go("sure") },
      !$("get").hidden && { label: "Install the game", go: () => $("get").click() },
      title && !window.keris && { label: "Older game: the market", go: () => location.href = "market/" },
      window.keris?.quit && { label: "Quit", go: () => (keeper.save(), window.keris.quit()) }
    ],
    sure: () => [{ label: "Keep my game", go: back }, { label: "Delete it and start again", go: restart }],
    settings: () => {
      const g = chosen(), c = cycle();
      return [
        { label: "Sound", value: taste.loud ? taste.loud + "%" : say("Off"), turn: (w) => prefer("loud", turn(LOUD, taste.loud, w)), wrap: [LOUD, "loud"] },
        { label: "Look speed", value: taste.swift + "%", turn: (w) => prefer("swift", turn(SWIFT, taste.swift, w)), wrap: [SWIFT, "swift"] },
        { label: "Invert look", value: yes(taste.flip), turn: () => prefer("flip", 1 - taste.flip) },
        { label: "Hints", value: yes(taste.hints), turn: () => (prefer("hints", 1 - taste.hints), taste.hints && hints?.again()) },
        c && { label: "A full day", value: c.minutes ? say("%1 minutes").replace("%1", c.minutes) : say("Time stands still"), turn: (w) => c.faster(w) },
        { label: "Graphics", value: say(g.name) + (g.auto ? ` (${say("Auto")})` : ""), turn: (w) => choose(w) },
        pic && { label: "Picture", value: say(pic.name), turn: (w) => pic.next(w) },
        document.fullscreenEnabled && (screened() || !full.matches) && { label: "Full screen", value: yes(screened()), turn: () => (screened() ? document.exitFullscreen() : widen())?.catch?.(() => null) },
        { label: "Language", value: lang === "ms" ? "Bahasa Melayu" : "English", turn: () => {
          keep("lang", lang === "ms" ? "en" : "ms");
          keeper.save();
          if (!title) sessionStorage.setItem("keris-play", "1");
          location.reload();
        } },
        { label: "Back", go: back }
      ];
    },
    controls: () => [{ label: "Back", go: back }]
  };
  const HEADS = { settings: "Settings", controls: "Controls", sure: "Start again?" };
  const draw = () => {
    const c = cycle(), how = device(hero);
    rows = PAGES[page]().filter(Boolean);
    at = max(0, min(rows.length - 1, at));
    head.textContent = page === "root" ? title ? "KERIS" : say("Paused") : say(HEADS[page]);
    box.className = [title && "title", page].filter(Boolean).join(" ");
    nav.replaceChildren(...page === "controls" ? [table(how)] : [], ...rows.map((o, i) => {
      const b = document.createElement("button");
      b.append(Object.assign(document.createElement("span"), { textContent: say(o.label) }));
      if (o.value) b.insertAdjacentHTML("beforeend", "<i>‹</i>"), b.append(Object.assign(document.createElement("em"), { textContent: o.value })), b.insertAdjacentHTML("beforeend", "<i>›</i>");
      b.onclick = (e) => (at = i, e.detail && o.value ? spin(o, e.target.tagName === "I" && e.target === b.children[1] ? -1 : 1, true) : act());
      b.onpointerenter = () => (at = i, mark());
      return b;
    }));
    foot.textContent = page === "settings" ? chosen().later ? say("The new graphics start the next time you open the game.") : "" : page === "sure" ? say("Your saved game will be deleted. Your settings stay.") : page === "root" && !title ? `${hero.away ? say("Kuala Lumpur, 2026") : `${say("Melaka, 1511")} · ${clock(c?.time ?? 19)} · ${world.pitis ?? 0} pitis`}` : "";
    mark();
  };
  const table = (how) => {
    const d = document.createElement("dl");
    for (const [k, v] of CONTROLS[how]) {
      const a = document.createElement("dt"), b = document.createElement("dd"), pic = k[0] === "*" && icon(k.slice(1));
      if (pic) a.innerHTML = pic.svg;
      else a.textContent = say(k);
      b.textContent = say(v);
      d.append(a, b);
    }
    return d;
  };
  const mark = () => {
    const all = nav.querySelectorAll("button");
    all.forEach((b, i) => b.classList.toggle("at", i === at));
    if (document.activeElement !== all[at]) all[at]?.focus({ preventScroll: page === "controls" });
  };
  const spin = (o, way, round) => {
    const was = round && o.wrap && taste[o.wrap[1]];
    o.turn?.(way);
    if (round && o.wrap && was === taste[o.wrap[1]]) prefer(o.wrap[1], o.wrap[0].at(way > 0 ? 0 : -1));
    draw();
  };
  const act = () => {
    const o = rows[at];
    o?.go ? o.go() : o && spin(o, 1, true);
  };
  const move = (dx, dy) => {
    if (dy && page === "controls") return box.firstElementChild.scrollBy({ top: dy * 90 });
    if (dy) at = (at + dy + rows.length) % rows.length, mark();
    else if (dx && rows[at]?.turn) spin(rows[at], dx);
  };
  const pads = () => {
    if (!world.halt) return;
    const g = navigator.getGamepads?.()?.find?.((g) => g?.mapping === "standard"), now = g?.buttons.map((b) => b.pressed) ?? [], hit = (i) => now[i] && !held[i];
    if (g) {
      const x = g.axes[0], y = g.axes[1], way = abs(y) > 0.55 ? Math.sign(y) * 2 : abs(x) > 0.55 ? Math.sign(x) : 0, t = performance.now();
      if (!hero.padded && (way || now.some(Boolean))) hero.padded = true, draw();
      if (!way) push = 0;
      else if (t > push) push = t + (push ? 150 : 380), abs(way) > 1 ? move(0, way / 2) : move(way, 0);
      if (hit(12)) move(0, -1);
      if (hit(13)) move(0, 1);
      if (hit(14)) move(-1, 0);
      if (hit(15)) move(1, 0);
      if (hit(0)) held = now, act();
      else if (hit(1)) held = now, back();
      else if (hit(9) && !title) held = now, close();
    }
    hero.pads = held = now;
    requestAnimationFrame(pads);
  };
  const open = (first = false) => {
    if (world.halt || world.paper) return;
    title = first === true;
    world.halt = true;
    page = "root";
    at = 0;
    from = [];
    hero.drop();
    locked = !!document.pointerLockElement;
    document.exitPointerLock?.();
    if (!title) keeper.save();
    box.hidden = false;
    document.body.classList.add("halt");
    draw();
    held = Array(20).fill(true);
    requestAnimationFrame(pads);
  };
  const close = () => {
    if (!world.halt) return;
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
  addEventListener("keydown", (e) => {
    if (!world.halt) return;
    if (e.ctrlKey || e.metaKey || /^F\d/.test(e.code)) return;
    e.stopImmediatePropagation();
    if (e.code !== "Tab") e.preventDefault();
    const to = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
    if (e.code === "Tab") e.preventDefault(), move(0, e.shiftKey ? -1 : 1);
    else if (to) move(...to);
    else if (e.repeat) return;
    else if (/^(Enter|NumpadEnter|Space|KeyE)$/.test(e.code)) act();
    else if (e.code === "Escape" || e.code === "Backspace") back();
  }, true);
  addEventListener("keydown", (e) => e.code === "Escape" && !e.repeat && !e.defaultPrevented && !document.fullscreenElement?.matches("video") && open());
  let had = false;
  document.addEventListener("pointerlockchange", () => {
    const has = !!document.pointerLockElement;
    if (had && !has && !world.paper) open();
    had = has;
  });
  for (const e of ["fullscreenchange", "resize"]) (e === "resize" ? window : document).addEventListener(e, () => world.halt && (draw(), redraw()));
  return { open, close, get on() {
    return !!world.halt;
  } };
}
