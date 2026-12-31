import fs from "node:fs";
import os from "node:os";
import { options, serve, visit } from "./open.mjs";

const { seed = 1, only, seconds = 45, trace, lang, input, size = 3 } = options();
const INPUTS = ["keys", "touch", "pad"];
const runs = only ? [+only] : Array.from({ length: +size }, (_, i) => +seed + i);

function before() {
  const real = performance.now.bind(performance), later = window.setTimeout.bind(window), frames = window.requestAnimationFrame.bind(window);
  let now = 0, on = false, id = 1e6, list = [];
  const clock = window.__clock = { real, later, start(seed) {
    let s = seed >>> 0;
    Math.random = () => {
      s = s + 0x6d2b79f5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    now = real();
    on = true;
  }, forward(ms) {
    const end = now + ms, due = list.filter((o) => o.at <= end).sort((a, b) => a.at - b.at || a.id - b.id);
    list = list.filter((o) => o.at > end);
    for (const o of due) try {
      o.f(...o.args);
    } catch (e) {
      window.reportError(e);
    }
    now = Math.max(now, end);
  } };
  performance.now = () => on ? now += 0.002 : real();
  window.setTimeout = (f, ms = 0, ...args) => on && ms > 0 ? (list.push({ f, args, at: now + ms, id: ++id }), id) : later(f, ms, ...args);
  const clear = window.clearTimeout.bind(window);
  window.clearTimeout = (n) => n > 1e6 ? void (list = list.filter((o) => o.id !== n)) : clear(n);
  window.requestAnimationFrame = (f) => on ? (list.push({ f: () => f(now), args: [], at: now + 1, id: ++id }), id) : frames(f);
  for (const k of ["setPointerCapture", "releasePointerCapture"]) Element.prototype[k] = () => {};
  const pad = window.__pad = { mapping: "standard", connected: true, index: 0, id: "bot", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), on: false };
  navigator.getGamepads = () => pad.on ? [pad] : [];
}

function bot({ seed, input, start, trace }) {
  const hero = window.__hero, world = window.__world, clock = window.__clock, now = () => window.__now, found = new Map(), trail = [], did = {}, part = (k) => hero.parts.find((p) => p[k])?.[k];
  window.__stop = true;
  document.head.append(Object.assign(document.createElement("style"), { textContent: "*{transition:none!important;animation:none!important}" }));
  clock.start(seed);
  let s = seed * 7919, step = 0, last = "", spent = 0, place = "", stuck = 0, dirty = 0;
  const r = () => {
    s = s + 0x6d2b79f5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }, any = (l) => l[Math.floor(r() * l.length)], n = (v) => Number.isFinite(v) ? +v.toFixed(2) : String(v);
  const where = () => now()?.on ? `2026 ${now().state.room} ${n(now().state.x)},${n(now().state.z)}` : `${place} ${n(hero.x)},${n(hero.feet)},${n(hero.z)} ${hero.mode?.name ?? "on foot"}`;
  const fault = (kind, text, more) => {
    const k = kind + ": " + text;
    if (found.has(k)) return void found.get(k).times++;
    found.set(k, { kind, text, more, step, where: where(), trail: trail.slice(-8), times: 1 });
  };
  window.addEventListener("error", (e) => fault("error", (e.error?.stack ?? e.message).split("\n").slice(0, 4).join(" < ")));
  window.addEventListener("unhandledrejection", (e) => fault("error", "promise " + (e.reason?.stack ?? e.reason)));
  const halted = () => world.paper || world.halt && !world.live;
  const tick = (draw) => {
    clock.forward(1000 / 30);
    if (halted()) return;
    const a = clock.real();
    try {
      window.__tick(1 / 30, !draw);
    } catch (e) {
      fault("error", (e.stack ?? String(e)).split("\n").slice(0, 4).join(" < "));
    }
    const ms = clock.real() - a;
    if (ms > 6000 && !draw) fault("freeze", "one step took more than 6 seconds");
    if (now()?.on) {
      const o = now().state;
      if (![o.x, o.z, o.ground].every(Number.isFinite)) fault("NaN", "position in 2026");
      return;
    }
    for (const k of ["x", "z", "feet", "yaw", "pitch", "energy", "health", "speed"]) if (hero[k] !== undefined && !Number.isFinite(hero[k])) {
      fault("NaN", k);
      dirty++;
    }
    const c = window.__cam.position;
    if (![c.x, c.y, c.z].every(Number.isFinite)) fault("NaN", "camera");
    if (hero.feet < -30) fault("fell", "below the world"), dirty++;
  };
  const run = (sec) => {
    for (let i = 0; i < sec * 30; i++) tick(false);
  };
  const key = (code, type) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
  const pointer = (o, type, x, y, id = 5) => o.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true }));
  const canvas = hero.canvas, seen = (o) => {
    if (!o.getClientRects().length) return false;
    let k = 1;
    for (let e = o; e; e = e.parentElement) {
      const c = getComputedStyle(e);
      if (c.visibility === "hidden") return false;
      k *= +c.opacity;
    }
    return k > 0.3;
  };
  const press = (o) => {
    const b = o.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    pointer(o, "pointerdown", x, y, 7);
    run(0.1);
    pointer(o, "pointerup", x, y, 7);
    if (o.isConnected && o.onclick) o.click();
  };
  const walk = (x, z, sec, fast) => {
    const pad = window.__pad;
    if (input === "touch") {
      const w = innerWidth * 0.2, h = innerHeight * 0.7;
      pointer(canvas, "pointerdown", w, h);
      pointer(canvas, "pointermove", w + x * 60, h - z * 60);
      if (fast) pointer(document.getElementById("dash"), "pointerdown", 0, 0, 8);
      run(sec);
      if (fast) pointer(document.getElementById("dash"), "pointerup", 0, 0, 8);
      pointer(canvas, "pointerup", w, h);
    } else if (input === "pad") {
      pad.axes[0] = x;
      pad.axes[1] = -z;
      pad.buttons[7].pressed = fast;
      run(sec);
      pad.axes[0] = pad.axes[1] = 0;
      pad.buttons[7].pressed = false;
    } else {
      const l = [z > 0.4 && "KeyW", z < -0.4 && "KeyS", x > 0.4 && "KeyD", x < -0.4 && "KeyA", fast && "ShiftLeft"].filter(Boolean);
      for (const c of l) key(c, "keydown");
      run(sec);
      for (const c of l) key(c, "keyup");
    }
  };
  const PAD = { Space: 0, KeyC: 1, KeyE: 2, KeyV: 6, Tab: 8, Escape: 9, KeyT: 13, KeyK: 14 }, TOUCH = { Space: "up", KeyC: "low", Tab: "chart", Escape: "gear", KeyK: "back" };
  const tap = (code, hold = 0.06) => {
    if (input === "pad" && code in PAD) {
      window.__pad.buttons[PAD[code]].pressed = true;
      run(hold);
      window.__pad.buttons[PAD[code]].pressed = false;
    } else if (input === "touch" && code in TOUCH) {
      const o = document.getElementById(TOUCH[code]);
      if (o && !o.hidden) press(o);
    } else {
      key(code, "keydown");
      run(hold);
      key(code, "keyup");
    }
    run(0.1);
  };
  const act = (o, name) => {
    trail.push(name);
    if (o.hold) {
      if (input === "touch") hero.grip = true;
      else key("KeyE", "keydown");
      if (typeof o.hold === "string") o.go();
      run(0.4 + r() * 3);
      hero.grip = false;
      key("KeyE", "keyup");
    } else if (input === "touch") {
      const b = [...document.querySelectorAll("#more button")].find((b) => b.getAttribute("aria-label") === o.label || b.textContent.includes(o.label));
      b ? press(b) : o.go();
    } else if (o === hero.offer) tap("KeyE");
    else if (o.key?.length === 1) tap("Key" + o.key);
    else o.go();
    did[name] = (did[name] ?? 0) + 1;
    run(0.3 + r());
  };
  const pages = ["menu", "map", "dock", "shop", "surat", "moves"];
  const shown = () => pages.map((k) => document.getElementById(k)).find((o) => o && !o.hidden && (o.id !== "map" || world.paper) && seen(o));
  const page = () => {
    const o = shown();
    if (!o) return false;
    const l = [...o.querySelectorAll("button")].filter((b) => seen(b) && !/Quit|Keluar|New game|Permainan baru|Delete it|Padam|Language|Bahasa|market|pasar|Install|Pasang|Full screen|Skrin penuh/.test(b.textContent));
    const b = r() < (o.id === "map" ? 0.3 : 0.75) && any(l);
    trail.push(b ? `${o.id}: ${b.textContent.trim().slice(0, 40) || b.ariaLabel}` : `${o.id}: back`);
    if (b) did[o.id + " page"] = (did[o.id + " page"] ?? 0) + 1, b.click();
    else key("Escape", "keydown"), key("Escape", "keyup");
    run(0.3);
    return true;
  };
  const LAYERS = ["#keys span", "#touch button", "#vitals>div", "#breath", "#calm", "#gain", "#hulls", "#race", "#raga", "#pips", "#close", "#spirit", "#pitis", "#wanted", "#bubble", "#thought", "#place", "#heard", "#chat", "#shut", "#tools button"];
  const boxes = (o) => {
    const l = [], w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.data.trim() && seen(w.currentNode.parentElement)) {
      const g = document.createRange();
      g.selectNodeContents(w.currentNode);
      l.push(...g.getClientRects());
    }
    for (const e of [o, ...o.querySelectorAll("*")]) if (seen(e) && (e.tagName === "svg" || getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)")) l.push(e.getBoundingClientRect());
    return l.filter((b) => b.width > 2 && b.height > 1);
  };
  const layout = () => {
    if (shown()) {
      const o = shown(), [box] = [o.firstElementChild.getBoundingClientRect()];
      if (o.id !== "map" && (box.left < -2 || box.right > innerWidth + 2)) fault("layout", `${o.id} page is wider than the screen`);
      return;
    }
    const list = LAYERS.flatMap((q) => [...document.querySelectorAll(q)].filter(seen).map((o) => ({ q, o, l: boxes(o) }))).filter((a) => a.l.length);
    const name = (a) => a.q, words = (a) => `"${(a.o.innerText || a.o.ariaLabel || "").replace(/\s+/g, " ").slice(0, 60)}" ${a.l.slice(-1).map((b) => [b.left, b.top, b.right, b.bottom].map(Math.round))}`;
    for (const a of list) for (const b of a.l) if (b.left < -3 || b.top < -3 || b.right > innerWidth + 3 || b.bottom > innerHeight + 3) fault("off screen", name(a), words(a));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.o.contains(b.o) || b.o.contains(a.o)) continue;
      if (a.l.some((p) => b.l.some((q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 4 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3))) fault("overlap", `${name(a)} on ${name(b)}`, `${words(a)} on ${words(b)}`);
    }
  };
  const height = (x, z) => {
    for (const y of [0.6, 1.5, 3, 6, 10, 16, 25, 40, 70, 110]) {
      const f = hero.floor(x, z, y);
      if (Number.isFinite(f)) return f;
    }
  };
  const put = async (name, x, z, y = height(x, z)) => {
    hero.offer = null;
    const yaw = r() * 6.28;
    Object.assign(hero, { x: 0, z: 5.2, feet: 0, action: null });
    if (hero.mode?.name !== "helm") hero.mode = null;
    for (let i = 0; i < 40; i++) {
      Object.assign(hero, { x: 0, z: 5.2 });
      tick(false);
    }
    world.away = x < -100 || x > 60 || z < -200 ? 1 : 0;
    part("country").fill(x, z);
    Object.assign(hero, { x, z, yaw, pitch: -0.1, turned: yaw + Math.PI, heading: yaw + Math.PI, stride: 0, feet: height(x, z) ?? y ?? 0 });
    place = name;
    trail.push("go to " + name);
    if (x < -46 || x > 34 || z < -146) for (const k of ["towns", "wilds"]) {
      const from = clock.real();
      let done = false;
      Promise.resolve(part(k)?.rush?.()).then(() => done = true);
      while (!done && clock.real() - from < 12000) await new Promise((f) => clock.later(f, 20));
    }
    run(0.5);
    await new Promise((f) => clock.later(f, 150));
    run(0.5);
  };
  const near = (p, d = 1.4) => [p.x + Math.sin(r() * 6.28) * d, p.z + Math.cos(r() * 6.28) * d];
  const PLACES = { jetty: [0, 5.2], kampung: [-3, -52], gate: [-14, -72], hall: [-10.6, -139], mosque: [-38, -47], beach: [-58, -27], upeh: [-215, -90], market: [-224, -78], quay: [-300, -39], hilir: [300, -58], "hilir lane": [410, -60], muar: [1290, -165], "muar path": [1310, -188], rice: [120, -560], hill: [400, -560], bunga: [-124, -290], jungle: [-62, -900], river: [-112, -112] };
  const people = () => [...part("rakyat")?.people ?? [], ...world.crew ?? []].map((q) => q.p).filter(Boolean);
  const goals = {
    async place() {
      const k = any(Object.keys(PLACES));
      await put(k, ...PLACES[k]);
    },
    async person() {
      const p = any(people().filter((p) => Number.isFinite(p.x)));
      if (p) await put("beside " + p.who, ...near(p));
    },
    async fight() {
      const p = any(part("nav") && hero.parts.find((q) => q.nav).guards);
      if (!p) return;
      await put("beside a guard", ...near(p, 1.2));
      for (let i = 0; i < 6; i++) {
        hero.yaw = Math.atan2(hero.x - p.x, hero.z - p.z);
        trail.push("strike");
        tap("KeyJ");
        run(0.5);
        if (r() < 0.4) tap("KeyL", 0.5);
      }
    },
    async stone() {
      await put("jetty", 0, 5.2, 0);
      if (!hero.offer) return;
      act(hero.offer, hero.offer.label);
      run(1);
      const p = any([...hero.parts.find((q) => q.nav).guards, ...people()].filter((p) => Math.hypot(p.x, p.z) < 60)), d = 5;
      if (!p) return;
      Object.assign(hero, { x: p.x, z: p.z + d, yaw: 0, pitch: 0, turned: Math.PI, heading: Math.PI });
      hero.feet = height(hero.x, hero.z) ?? 0;
      run(0.2);
      const o = hero.acts?.find((o) => o.key === "F");
      if (o) act(o, "Throw at someone"), run(1.5);
    },
    async horse() {
      const h = any(part("herd") ?? []), p = h?.steed ?? h;
      if (Number.isFinite(p?.x)) await put("beside the horse", ...near(p, 1.6));
      else {
        const t = h?.spec?.at ?? h?.home;
        if (t) await put("the horses", t[0] ?? t.x, t[1] ?? t.z);
      }
    },
    async sampan() {
      const b = part("boat");
      if (b) await put("the sampan", b.x + 0.9, b.z, 0);
    },
    async ship() {
      const k = part("kapal");
      await put("the ship", ...k.toWorld ? (([x, z]) => [x, z])(Object.values(k.toWorld(0, 0))) : [k.b.x, k.b.z]);
      const from = clock.real();
      while (!k.ready && clock.real() - from < 15000) await new Promise((f) => clock.later(f, 30)), tick(false);
      if (k.ready && !hero.mode) trail.push("take the helm"), k.take(hero), run(1);
    }
  };
  const moves = [
    [10, () => {
      const a = r() * 6.28, fast = r() < 0.35, sec = 0.6 + r() * 2;
      trail.push(`${fast ? "run" : "walk"} ${sec.toFixed(1)}s`);
      walk(Math.sin(a), Math.max(-1, Math.cos(a) + 0.4), sec, fast);
    }],
    [5, () => (trail.push("look"), hero.look((r() - 0.5) * 3, (r() - 0.5) * 0.5), run(0.2))],
    [4, () => (trail.push("jump"), input === "keys" ? (key("KeyW", "keydown"), key("ShiftLeft", "keydown"), run(0.4), tap("Space"), run(0.6), key("KeyW", "keyup"), key("ShiftLeft", "keyup")) : tap("Space"), run(0.4))],
    [2, () => (trail.push("crouch"), tap("KeyC"))],
    [1, () => (trail.push("focus"), tap("KeyV"))],
    [1, () => (trail.push("whistle"), tap("KeyT"))],
    [1, () => (trail.push("open the map"), tap("Tab"))],
    [1, () => (trail.push("open the menu"), tap("Escape"))],
    [12, () => {
      const all = [hero.offer, ...hero.acts ?? []].filter((o) => o && !/K$/.test(o.key ?? ""));
      const o = hero.offer && r() < 0.6 ? hero.offer : any(all);
      o ? act(o, o.label ?? o.text) : walk(0, 1, 0.8, false);
    }]
  ], total = moves.reduce((a, [w]) => a + w, 0);
  const free = async () => {
    if (hero.mode || hero.action || now()?.on || hero.energy < 0.3 || shown()) return;
    const x = hero.x, z = hero.z;
    if (hero.held || hero.floored) return;
    let far = 0;
    for (let i = 0; i < 8 && far < 0.4 && !hero.mode; i++) {
      hero.yaw = i * Math.PI / 4;
      key("KeyW", "keydown");
      run(0.5);
      key("KeyW", "keyup");
      far = Math.max(far, Math.hypot(hero.x - x, hero.z - z));
    }
    if (far < 0.4 && !hero.mode && !hero.action) fault("stuck", `cannot walk away at ${Math.round(x)},${Math.round(z)}`);
  };
  return {
    async go(seconds) {
      const end = clock.real() + seconds * 1000;
      await goals[start]?.();
      while (clock.real() < end) {
        step++;
        if (trace) console.debug(step, where(), trail.at(-1));
        if (!page()) {
          if (step % 14 === 0 && !hero.mode && !now()?.on) await goals[any(["place", "place", "person", "person", "fight", "stone", "horse", "sampan", "ship"])]();
          else {
            let k = r() * total;
            for (const [w, f] of moves) if ((k -= w) <= 0) {
              f();
              break;
            }
          }
        }
        if (step % 3 === 0) layout();
        if (step % 25 === 0) await free();
        if (step % 40 === 0) tick(true);
        if (now()?.on && step % 60 === 0) hero.offer = null, trail.push("hold the keris"), now().set({ open: 1, p: 1 }), run(2);
        if (dirty) {
          await put("jetty", 0, 5.2, 0);
          hero.mode = null;
          dirty = 0;
        }
        await new Promise((f) => clock.later(f));
      }
      return { step, did, found: [...found.values()] };
    },
    keep: () => window.__save?.save?.()
  };
}

const START = ["stone", "ship", "sampan", "fight", "horse", "person"];
const SCREEN = { keys: { viewport: { width: 1280, height: 800 } }, touch: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, pad: { viewport: { width: 1280, height: 800 } } };
fs.mkdirSync("qa", { recursive: true });
const site = await serve(), t0 = Date.now(), all = [], say = (...a) => trace && console.error(`${Math.round((Date.now() - t0) / 1000)}s`, ...a);

async function one(seed) {
  const how = input ?? INPUTS[seed % 3], tongue = lang ?? (seed % 2 ? "en" : "ms"), start = START[seed % START.length];
  const { page, faults } = await visit(site, `?test&try&save&scale=.2&profile=phone${seed % 5 === 0 ? "&now" : ""}`, { context: SCREEN[how], before, keep: { "keris-lang": tongue } });
  if (trace) page.on("console", (m) => m.type() === "debug" && fs.appendFileSync(`qa/bot-${seed}.log`, m.text() + "\n"));
  if (how === "pad") await page.evaluate(() => window.__pad.on = true);
  say(seed, "loaded");
  const play = async (part, sec) => {
    await page.evaluate(`window.__bot = (${bot})(${JSON.stringify({ seed: seed * 10 + part, input: how, start, trace: !!trace })})`);
    return page.evaluate((s) => window.__bot.go(s), sec);
  };
  const a = await play(0, seconds * 0.7);
  say(seed, "played", a.step);
  await page.evaluate(() => window.__bot.keep());
  await page.reload();
  await page.waitForFunction("window.__ready", null, { timeout: 240000 });
  if (how === "pad") await page.evaluate(() => window.__pad.on = true);
  say(seed, "reloaded");
  const b = await play(1, seconds * 0.3);
  await page.context().close();
  const did = { ...a.did };
  for (const [k, v] of Object.entries(b.did)) did[k] = (did[k] ?? 0) + v;
  say(seed, "done");
  all.push({ seed, how, tongue, steps: a.step + b.step, did, found: [...a.found, ...b.found.map((o) => ({ ...o, after: "reload" }))], faults: [...new Set(faults)] });
}

const jobs = [...runs], work = async () => {
  while (jobs.length) {
    const seed = jobs.shift();
    await one(seed).catch((e) => all.push({ seed, steps: 0, did: {}, found: [], faults: ["the run stopped: " + e.message.slice(0, 500)] }));
  }
};
await Promise.all(Array.from({ length: Math.max(1, Math.min(3, Math.floor(os.freemem() / 4e9))) }, work));
await site.close();
all.sort((a, b) => a.seed - b.seed);
let bad = 0;
for (const o of all) {
  console.log(`\nseed ${o.seed} · ${o.how} · ${o.tongue} · ${o.steps} steps · ${Object.keys(o.did).length} different actions`);
  if (trace) console.log(" ", Object.entries(o.did).map(([k, v]) => `${k} ${v}`).join(", "));
  for (const f of o.faults) bad++, console.log("  FAULT", f);
  for (const f of o.found) bad++, console.log(`  ${f.kind.toUpperCase()} ${f.text}  ×${f.times}${f.more ? "\n    " + f.more : ""}\n    step ${f.step}${f.after ? " after reload" : ""} at ${f.where}\n    ${f.trail.join(" > ")}`);
}
fs.writeFileSync("qa/bot.json", JSON.stringify(all, null, 1));
console.log(`\n${bad} faults in ${runs.length} runs, ${Math.round((Date.now() - t0) / 1000)}s. Repeat one with --only=SEED --trace`);
process.exitCode = bad ? 1 : 0;
