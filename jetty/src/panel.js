import { say } from "./words.js";
const { abs, max, min, sign } = Math;

export function aside(id) {
  const box = Object.assign(document.createElement("div"), { id, className: "shop", hidden: true });
  box.innerHTML = "<div><h1></h1><h2></h2><nav></nav><p></p></div>";
  document.body.append(box);
  const [head, sum, nav, foot] = box.firstElementChild.children;
  return { box, head, sum, nav, foot, show(on) {
    box.hidden = !on;
    document.body.classList.toggle("halt", on);
    if (on) document.exitPointerLock?.();
    else document.activeElement?.blur?.();
  } };
}

export function panel({ nav, hero, on, back, start, seen, scrolls, chosen, side }) {
  let at = 0, rows = [], held = [], push = 0;
  const mark = () => {
    const all = nav.querySelectorAll("button");
    all.forEach((b, i) => b.classList.toggle("at", i === at));
    if (document.activeElement !== all[at]) all[at]?.focus({ preventScroll: !!scrolls?.() });
    if (!scrolls?.()) all[at]?.scrollIntoView?.({ block: "nearest" });
    chosen?.(rows[at]);
  };
  const act = () => {
    const o = rows[at];
    o?.go ? o.go() : o?.turn?.(1, true);
  };
  const move = (dx, dy) => {
    if (dy && scrolls?.()) return scrolls().scrollBy({ top: dy * 90 });
    if (dy) at = (at + dy + rows.length) % rows.length, mark();
    else if (dx) rows[at]?.turn?.(dx);
  };
  const fill = (list, to = at) => {
    rows = list.filter(Boolean);
    at = max(0, min(rows.length - 1, to));
    nav.replaceChildren(...rows.map((o, i) => {
      const b = document.createElement("button");
      if (o.dot) b.append(Object.assign(document.createElement("u"), { style: `background:${o.dot}` }));
      b.append(Object.assign(document.createElement("span"), { textContent: say(o.label) }));
      const value = o.value && Object.assign(document.createElement("em"), { textContent: o.value });
      const note = (text) => text !== undefined && b.append(Object.assign(document.createElement("small"), { textContent: text }));
      if (o.turn) note(o.less), b.insertAdjacentHTML("beforeend", `<i aria-hidden="true">‹</i>`), b.append(value), b.insertAdjacentHTML("beforeend", `<i aria-hidden="true">›</i>`), note(o.more);
      else if (value) b.append(value);
      b.onclick = (e) => {
        at = i;
        mark();
        if (o.turn) o.turn(e.target.nextElementSibling?.tagName === "EM" && e.target.tagName === "I" ? -1 : 1, true);
        else act();
      };
      b.onpointerenter = (e) => e.pointerType === "mouse" && (at = i, mark());
      return b;
    }));
    mark();
  };
  const pads = () => {
    if (!on()) return;
    const g = navigator.getGamepads?.()?.find?.((g) => g?.mapping === "standard"), now = g?.buttons.map((b) => b.pressed) ?? [], hit = (i) => now[i] && !held[i];
    if (g) {
      const x = g.axes[0], y = g.axes[1], way = abs(y) > 0.55 ? sign(y) * 2 : abs(x) > 0.55 ? sign(x) : 0, t = performance.now();
      if (!hero.padded && (way || now.some(Boolean))) hero.padded = true, seen?.();
      if (!way) push = 0;
      else if (t > push) push = t + (push ? 150 : 380), abs(way) > 1 ? move(0, way / 2) : move(way, 0);
      if (hit(4)) side?.(-1);
      if (hit(5)) side?.(1);
      if (hit(12)) move(0, -1);
      if (hit(13)) move(0, 1);
      if (hit(14)) move(-1, 0);
      if (hit(15)) move(1, 0);
      const was = held;
      held = now;
      if (now[0] && !was[0]) act();
      else if (now[1] && !was[1]) back();
      else if (now[9] && !was[9]) start?.();
    }
    hero.pads = held = now;
    requestAnimationFrame(pads);
  };
  addEventListener("keydown", (e) => {
    if (!on() || e.ctrlKey || e.metaKey || /^F\d/.test(e.code)) return;
    const code = e.raw ?? e.code;
    e.stopImmediatePropagation();
    e.preventDefault();
    const to = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], Tab: [0, e.shiftKey ? -1 : 1] }[code];
    if (to) move(...to);
    else if (e.repeat) return;
    else if (/^(Enter|NumpadEnter|Space|KeyE)$/.test(code)) act();
    else if (code === "Escape" || code === "Backspace") back();
    else if (code === "KeyQ" || code === "BracketLeft") side?.(-1);
    else if (code === "KeyR" || code === "BracketRight") side?.(1);
  }, true);
  return { fill, get at() {
    return at;
  }, wake() {
    held = Array(20).fill(true);
    requestAnimationFrame(pads);
  } };
}
