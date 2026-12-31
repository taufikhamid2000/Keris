import { primaryActions } from "./actions.js";
import { taste } from "./taste.js";
const PADS = ["", "KeyC", "KeyE", "", "", "Guard", "", "ShiftLeft"], REST = 1.5;

export function latch(p) {
  const keys = new Map(), pads = new Map(), spent = new Set();
  let gone = 0, going = false, raw = [];
  const fights = () => p.mode?.name === "fight", yes = () => true;
  const fits = { ShiftLeft: () => going, KeyC: () => p.mode?.name === "swim", KeyE: () => !!p.offer?.hold, KeyL: fights, Block: fights, Guard: fights };
  const starts = { ...fits, KeyL: yes, Block: yes, ShiftLeft: () => primaryActions(p.mode).dash === "Sprint" || primaryActions(p.mode).retreat };
  const may = (code) => !!taste.tap && !!starts[code]?.();
  const stop = (code) => (keys.delete(code), p.keys.delete(code));
  const over = (map, k, code) => {
    if (fits[code]()) map.set(k, p.t);
    return !taste.tap || p.t - map.get(k) > REST || code === "ShiftLeft" && p.spent;
  };
  return {
    press(code) {
      if (keys.has(code) && p.keys.has(code)) return stop(code);
      if (may(code)) keys.set(code, p.t);
    },
    release: (code) => keys.has(code),
    pads(now) {
      PADS.forEach((code, b) => {
        if (now[b] && !raw[b]) pads.delete(b) ? spent.add(b) : may(code) && pads.set(b, p.t);
        if (!now[b]) spent.delete(b);
      });
      raw = now;
      return now.map((on, b) => pads.has(b) || on && !spent.has(b));
    },
    step() {
      going = p.tried.go > gone;
      gone = p.tried.go;
      for (const code of [...keys.keys()]) if (!p.keys.has(code)) keys.delete(code);
      else if (over(keys, code, code)) stop(code);
      for (const b of [...pads.keys()]) if (over(pads, b, PADS[b])) pads.delete(b);
    },
    on: (...codes) => codes.some((c) => keys.has(c) || pads.has(PADS.indexOf(c)))
  };
}
