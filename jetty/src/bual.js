import { Vector3 } from "three";
import { AGAIN, COLD, GREET, INSULT, OWN, POOLS, SOFTEN } from "./tutur.js";
import { say } from "./words.js";
const { abs, hypot, max, min, random } = Math, REACH = 5.2, AIM = 0.965;
export const short = (p) => (p.name ?? "").split(",")[0];
const KINDS = [[/guard|pengawal|sentry/i, "guard"], [/seller|trader|monger|changer|cook|penjual|pedagang|peniaga|saudagar|pengurup/i, "seller"], [/fisher|sailor|captain|deckhand|boat|net |nelayan|kelasi|nakhoda|perahu|pukat/i, "sea"], [/farmer|grower|gardener|cutter|gatherer|wood|petani|kebun|pemotong|pencari/i, "field"], [/imam|bilal|haji|ustaz/i, "faith"]];
export function kindOf(p) {
  if (p.child || p.tall < 1.4 || p.m?.dir === "budin") return "child";
  if (p.guard || p.beat) return "guard";
  if (p.who === "masjid") return "faith";
  if (p.who === "court" || p.who === "household" || p.who === "mendeliar") return "court";
  return KINDS.find(([r]) => r.test(p.name ?? ""))?.[1] ?? (p.crew ? "sea" : /^(Tok|Nek|Pak|Mak|Wak)\b/.test(p.name ?? "") ? "elder" : "any");
}
export function reply(p, mood, rude, count, last, rand = random) {
  const own = OWN[short(p)]?.[rude ? "rude" : "nice"] ?? [], kind = kindOf(p), pool = POOLS[kind][rude ? "rude" : "nice"], wide = kind === "child" || kind === "court" || kind === "guard" ? [] : POOLS.any[rude ? "rude" : "nice"];
  const from = rude ? mood <= -3 ? COLD : [...own, ...own, ...pool, ...wide] : mood <= -2 ? COLD : mood < 0 ? SOFTEN : count > 2 ? AGAIN : [...own, ...own, ...pool, ...wide], left = from.filter(([l]) => l !== last);
  const list = left.length ? left : from;
  return list[Math.floor(rand() * list.length)][0];
}

export async function loadBual({ world, folk }) {
  const at = new Vector3(), way = new Vector3(), moods = {}, last = {}, hello = {};
  let h = null, target = null, on = null, left = 0, answer = null, day = 0, me = null;
  const part = (k) => h.parts.find((p) => p[k])?.[k];
  const everyone = () => [...folk.list, ...part("guards") ?? [], ...part("fight")?.ready ? [Object.assign(part("fight").teacher.b, { tall: 1.55 })] : []];
  const shown = (p) => !p.gone && (p.m?.group?.visible ?? p.group?.visible ?? true);
  const aimed = (cam) => {
    let best = null, top = AIM;
    cam.getWorldDirection(way);
    for (const p of everyone()) {
      const d = hypot(p.x - h.x, p.z - h.z);
      if (d > REACH || d < 0.3 || abs(p.y - h.feet) > 1.6 || !shown(p)) continue;
      const k = max(...[0.75, 1.15, 1.45].map((u) => at.set(p.x, p.y + u * (p.tall ?? 1.5) / 1.5, p.z).sub(cam.position).normalize().dot(way))) - d * 0.002;
      if (k > top) top = k, best = p;
    }
    return best;
  };
  const key = (p) => short(p) || p.who || "?";
  const speak = (rude) => {
    const p = on, k = key(p), mood = moods[k] ?? 0, mine = rude ? INSULT : GREET;
    on = null;
    me = { x: h.x, y: h.feet, z: h.z, tall: 1.5, name: say("You") };
    folk.hail(me.name, say(mine[Math.floor(random() * mine.length)][0]), 1.5, me);
    hello[k] = (hello[k] ?? 0) + 1;
    last[k] = reply(p, mood, rude, hello[k], last[k]);
    answer = { p, line: last[k], t: 1.7, rude };
    p.lookUntil = Infinity;
    moods[k] = max(-4, min(3, mood + (rude ? -1 : mood < 0 ? 1 : hello[k] === 1 ? 1 : 0)));
    if (!rude && hello[k] === 1) world.trust = min(3, (world.trust || 0) + 0.05);
    if (rude) world.trust = max(0, (world.trust || 0) - 0.1);
    h.tried.talk = (h.tried.talk ?? 0) + 1;
  };
  const begin = () => {
    if (!h || on || h.away || h.mode || h.action || world.halt || world.paper || world.arrest || !target) return false;
    on = target;
    left = 7;
    return true;
  };
  addEventListener("keydown", (e) => e.code === "KeyX" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && begin());
  return {
    groups: [],
    bual: { begin, speak, aimed, moods, get on() {
      return on;
    }, get target() {
      return target;
    } },
    keep: () => ({ bual: Object.fromEntries(Object.entries(moods).filter(([, v]) => v)) }),
    recall: ({ bual }) => void Object.assign(moods, bual),
    update(hero, cam, dt) {
      if (!h) h = hero, h.chatty = begin;
      const now = part("dock")?.day ?? 0;
      if (now !== day) {
        day = now;
        for (const k in hello) delete hello[k];
        for (const k in moods) if (moods[k] < 0) moods[k]++;
      }
      if (me) me.x = h.x, me.y = h.feet, me.z = h.z;
      if (answer && (answer.t -= dt) < 0) {
        const { p, line, rude } = answer;
        answer = null;
        p.lookUntil = 0;
        if (!shown(p)) return;
        folk.hail(p.name, say(line), 2.6, p);
        if (!rude) return;
        if (p.away) folk.startle(p, h.x, h.z);
        if (kindOf(p) === "guard" && (moods[key(p)] ?? 0) <= -2) world.blame?.(1, "shove");
      }
      target = h.away || h.mode || h.action || h.sprinting || part("nav") && h.parts.find((p) => p.nav)?.hunted ? null : aimed(cam);
      if (on) {
        if ((left -= dt) < 0 || h.mode || h.action || hypot(on.x - h.x, on.z - h.z) > REACH + 1 || !shown(on)) return void (on = null);
        h.offer = { text: say("Be nice"), label: "Be nice", first: true, go: () => speak(false) };
        h.acts = [{ label: "Be rude", key: "R", go: () => speak(true) }, { label: "Hit", key: "J", go: () => (on = null, h.strike?.()) }];
        return;
      }
      if (target && !answer) h.acts.push({ label: "Talk", key: "X", pad: "L2", who: short(target), go: begin });
    }
  };
}
