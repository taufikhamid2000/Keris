import { keep, read } from "./taste.js";
const { cos, hypot, PI, round, sin } = Math, KEY = "save", EVERY = 10;
const near = (v) => round(v * 100) / 100, sound = (v, no) => Number.isFinite(v) ? v : no;

export function saved() {
  try {
    const s = JSON.parse(read(KEY));
    return s?.v === 1 && [s.x, s.y, s.z].every(Number.isFinite) ? s : null;
  } catch {
    return null;
  }
}
export function forget() {
  for (const k of [KEY, "2026", "silat", "hinted", "shot"]) keep(k, null);
}

export function keeper({ hero, world, off = false }) {
  const part = (k) => hero.parts.find((p) => p[k]);
  let clock = 0, on = !off, lastStep;
  const calm = () => {
    const m = hero.mode?.name;
    return !hero.away && !hero.action && (!m || m === "row" || m === "helm" || m === "ride" || m === "sit" || m === "fish") && !(part("nav")?.level > 0) && !(hero.health < 0.3) && hero.feet > -1.4;
  };
  const pack = () => {
    const horse = part("herd")?.herd.map((h) => {
      const s = h.steed ?? h;
      return [near(s.x), near(s.z), near(s.yaw)];
    }), boat = part("boat")?.boat, held = part("fishing")?.fishing.landed ?? part("hands")?.hands.held, { heirs } = part("heirs") ?? {}, damak = heirs && heirs.holder !== "damak" ? heirs.person("damak") : null;
    return {
      v: 1, x: near(hero.x), y: near(hero.feet), z: near(hero.z), yaw: near(hero.yaw), facing: near(hero.heading), mode: ["row", "ride"].includes(hero.mode?.name) ? hero.mode.name : null,
      energy: near(hero.energy), health: near(sound(hero.health, 1)), pitis: world.pitis, trust: near(world.trust ?? 0),
      time: near(part("cycle")?.cycle.time ?? 19), who: heirs?.holder, damak: damak && [near(damak.x), near(damak.y), near(damak.z)],
      held: held && { kind: held.kind, done: near(held.done ?? 0), ...held.kati && { kati: near(held.kati), size: near(held.size ?? 1) }, ...held.heard && { heard: held.heard } }, horse, boat: boat && [near(boat.x), near(boat.z), near(boat.hd)],
      did: [...hero.did ?? []], mused: [...hero.mused ?? []], more: Object.assign({}, ...hero.parts.map((p) => p.keep?.()))
    };
  };
  hero.saveVisit = () => {
    if (!on || !world.opening?.visit) return;
    const record = saved();
    if (!record?.more?.opening) return;
    record.more.opening = world.opening;
    keep(KEY, JSON.stringify(record));
  };
  const progress = () => world.opening && world.opening.line * 2 + Number(world.opening.sparred);
  const save = () => {
    if (!on || !calm()) return false;
    keep(KEY, JSON.stringify(pack()));
    lastStep = progress();
    clock = 0;
    world.snap = true;
    return true;
  };
  const beside = (x, z, y) => {
    for (const d of [1.7, 2.3, 3]) for (let i = 0; i < 12; i++) {
      const a = i * PI / 6, u = x + sin(a) * d, v = z + cos(a) * d, f = hero.floor(u, v, y + 0.5);
      if (Math.abs(f - y) < 0.7 && !hero.hits(u, v, f)) return [u, f, v];
    }
    return [x, y, z];
  };
  const restore = (s) => {
    const herd = part("herd")?.herd ?? [], b = part("boat"), hands = part("hands")?.hands;
    s.horse?.forEach(([x, z, yaw], i) => {
      const h = herd[i];
      if (!h || hypot(x, z) > 3000) return;
      Object.assign(h, { x, z, yaw });
      if (h.steed) Object.assign(h.steed, { x, z, yaw, y: h.steed.y }), h.steed.plant?.();
    });
    if (s.boat && b) [b.boat.x, b.boat.z, b.boat.hd] = s.boat;
    const [x, y, z] = s.mode === "ride" ? beside(s.x, s.z, s.y) : [s.x, s.y, s.z], f = hero.floor(x, z, y + 0.3);
    Object.assign(hero, { x, z, feet: Number.isFinite(f) && Math.abs(f - y) < 1.2 ? f : y, yaw: s.yaw, heading: s.facing, turned: s.facing, stride: 0, energy: sound(s.energy, 1), health: sound(s.health, 1), did: new Set(s.did) });
    hero.safe = hero.here();
    Object.assign(world, { pitis: sound(s.pitis, 10), trust: sound(s.trust, 0) });
    for (const i of s.mused ?? []) hero.mused?.add(i);
    part("cycle")?.cycle.set(sound(s.time, 19) % 24);
    if (s.held && hands) hands.give(hands.make(s.held.kind, x, y, z, { done: s.held.done, ...s.held.kati > 0 && { kati: s.held.kati, size: sound(s.held.size, 1) }, ...Array.isArray(s.held.heard) && { heard: s.held.heard } }));
    if (s.who && s.who !== "damak") part("heirs")?.heirs.be(s.who, { x: s.damak?.[0] ?? 0, y: s.damak?.[1] ?? 0, z: s.damak?.[2] ?? 5.2 });
    for (const p of hero.parts) p.recall?.(s.more ?? {});
    lastStep = progress();
    if (s.mode === "row" && b) b.aboard(hero);
  };
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => document.hidden && save());
  return {
    save,
    restore,
    stop: () => on = false,
    step: (dt) => ((clock += dt) > EVERY || lastStep !== progress()) && save()
  };
}
