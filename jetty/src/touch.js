import { palace } from "./istana.js";
import { primaryActions } from "./actions.js";
import { face } from "./icons.js";
import { keyName } from "./keys.js";
import { latch } from "./latch.js";
import { taste } from "./taste.js";
import { say } from "./words.js";
const { hypot, min, max } = Math, $ = (id) => document.getElementById(id), REACH = 52;

export function touch(p, canvas) {
  const stick = $("stick"), knob = stick.firstElementChild, more = $("more"), low = $("low"), bar = $("energy"), hint = $("keys"), coarse = matchMedia("(pointer:coarse)");
  const stay = latch(p);
  let held = false, sunk = "", thumb = null, bx = 0, by = 0, shown = "", tips = "", list = [];
  const rest = () => {
    thumb = null;
    p.stickX = p.stickZ = 0;
    stick.classList.remove("on");
  };
  const steer = (e) => {
    const x = e.clientX - bx, y = e.clientY - by, d = hypot(x, y) || 1;
    const k = min(1, max(0, d / REACH - 0.12) / 0.88) / d;
    p.stickX = x * k;
    p.stickZ = -y * k;
    stick.style.transform = `translate(${bx}px,${by}px)`;
    knob.style.transform = `translate(${x / d * min(d, REACH)}px,${y / d * min(d, REACH)}px)`;
  };
  const mine = (e) => e.pointerType !== "mouse" && thumb === null && e.clientX < innerWidth / 2;
  canvas.addEventListener("pointerdown", (e) => {
    if (!mine(e)) return;
    thumb = e.pointerId;
    try {
      canvas.setPointerCapture(thumb);
    } catch {
    }
    bx = e.clientX;
    by = e.clientY;
    steer(e);
    stick.classList.add("on");
  });
  canvas.addEventListener("pointermove", (e) => e.pointerId === thumb && steer(e));
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(n, (e) => e.pointerId === thumb && rest());
  addEventListener("blur", rest);
  rest();

  const button = (b, down, up) => {
    let id = null, x = 0, y = 0;
    b.onpointerdown = (e) => {
      if (id !== null || b.hidden) return;
      id = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      b.setPointerCapture(id);
      down();
    };
    b.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      p.look((e.clientX - x) * 4e-3, (e.clientY - y) * 4e-3);
      x = e.clientX;
      y = e.clientY;
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      up?.();
    };
  };
  const up = $("up"), dash = $("dash");
  button(up, () => {
    if (primaryActions(p.mode).up) p.press("Space");
  }, () => p.release("Space"));
  let since = 0, was = false;
  button(dash, () => {
    const action = primaryActions(p.mode).dash;
    if (action === "Strike") return p.strike?.();
    if (action === "Fire") return p.mode.fire();
    if (!action) return;
    was = p.latched;
    since = performance.now();
    p.dash = true;
  }, () => {
    if (!p.dash) return;
    p.dash = false;
    p.latched = primaryActions(p.mode).dash === "Sprint" && performance.now() - since < 300 && !was;
  });

  const lift = () => {
    if (held) p.release("KeyC");
    held = false;
  };
  button(low, () => {
    held = true;
    p.press("KeyC");
  }, lift);
  const down = () => {
    const mode = p.mode?.name, move = p.action?.name;
    if (mode === "swim") return "Dive";
    if (mode === "crouch") return "Stand up";
    if (p.mode?.holds || ["hang", "catch", "scale"].includes(move)) return "Let go";
    return !mode && !move && !p.away ? "Crouch" : null;
  };
  let previous, blow = "";
  const draw = () => {
    stay.step();
    if (p.grip && taste.tap && !p.offer?.hold) p.grip = false;
    const actions = primaryActions(p.mode);
    if (actions !== previous) {
      previous = actions;
      up.hidden = !actions.up;
      dash.hidden = !actions.dash;
      if (actions.up) face(up, actions.up);
      blow = actions.dash;
      if (blow) face(dash, blow);
    }
    const now = actions.dash === "Strike" && p.acts?.find((a) => a.go === p.strike)?.label === say("Stomp") ? "Stomp" : actions.dash;
    if (now && now !== blow) face(dash, blow = now);
    const { offer } = p, acts = p.acts ?? [], word = down() ?? "";
    if (word !== sunk) {
      sunk = word;
      if (word) face(low, word);
      low.hidden = !word;
      lift();
    }
    const extra = actions.dash === "Strike" ? acts.filter((a) => a.go !== p.strike) : actions.dash === "Fire" ? acts.filter((a) => a.label !== "Fire") : acts;
    const bare = coarse.matches && p.strike && !p.mode && !p.action && !p.away && !extra.some((o) => o.key === "J") ? [...extra, { label: "Hit", key: "J", go: p.strike }] : extra;
    list = offer ? [offer, ...bare] : bare;
    const names = (offer ? "!" : "") + list.map((a) => a.label).join("|");
    if (names !== shown && !(p.grip && offer?.hold)) {
      shown = names;
      p.grip = false;
      more.replaceChildren(...list.map(({ label }, i) => {
        const b = document.createElement("button");
        face(b, label);
        if (offer && !i) b.classList.add("main");
        let hold = null, kept = false;
        button(b, () => {
          hold = list[i]?.hold;
          if (typeof hold === "string") p.press(hold);
          else kept = p.grip && !!taste.tap, p.grip = !!hold && !kept;
          if (list[i]) p.tried.act++, list[i].go();
        }, () => {
          if (!taste.tap || kept || typeof hold === "string") p.grip = false;
          if (typeof hold === "string") p.release(hold);
        });
        return b;
      }));
    }
    const keys = coarse.matches ? (offer?.hold || offer?.tip) && offer.text ? `<span>${offer.text}</span>` : "" : (offer ? `<span><b>${p.padded ? "X" : say(keyName("KeyE"))}</b> ${offer.text ?? say(offer.label)}</span>` : "") + acts.map((a) => `<span><b>${p.padded ? a.pad ?? ["Y", "RB", "LB", "▲"][acts.filter((o) => !o.pad).indexOf(a)] ?? "" : a.key ? say(keyName(a.key)) : ""}</b> ${a.who ? say("Talk to %1").replace("%1", a.who) : say(a.label)}</span>`).join("");
    if (keys !== tips) hint.innerHTML = tips = keys;
    bar.style.opacity = +(p.energy < 0.995);
    bar.classList.toggle("tired", p.spent);
    bar.firstElementChild.style.transform = `scaleX(${p.energy})`;
    dash.classList.toggle("on", !!p.sprinting);
    [...more.children].forEach((b, i) => b.classList.toggle("on", !!taste.tap && (list[i]?.hold === "Block" ? stay.on("Block") : !!list[i]?.hold && !!p.grip)));
    dash.classList.toggle("wait", actions.dash === "Fire" && p.mode.loaded === false);
  };
  return { draw, stay, steers: (e) => e.pointerId === thumb };
}
