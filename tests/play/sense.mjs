import { options, serve, visit } from "./open.mjs";
import { HOUSES } from "../../jetty/src/plan.js";
import { bank, height, road, shoreline, WATER } from "../../jetty/src/map.js";
import { FLEET } from "../../jetty/src/berths.js";

const { only } = options(), { cos, hypot, max, min, sin } = Math, n = (v) => +v.toFixed(2), found = [];
const say = (what, x, z, why) => found.push(`${what} at (${n(x)}, ${n(z)}): ${why}`);
const around = (h, m = 0) => [[-h.w / 2 - m, -h.d / 2 - m], [h.w / 2 + m, -h.d / 2 - m], [h.w / 2 + m, h.d / 2 + h.front + m], [-h.w / 2 - m, h.d / 2 + h.front + m], [0, 0]].map(([a, b]) => [h.x + a * cos(h.yaw) + b * sin(h.yaw), h.z - a * sin(h.yaw) + b * cos(h.yaw)]);

for (const h of HOUSES) {
  const g = around(h).map(([x, z]) => height(x, z, true)), low = min(...g), high = max(...g), way = min(...around(h, -0.3).map(([x, z]) => road(x, z)));
  if (low < WATER + 0.25) say(h.kind, h.x, h.z, `over water, ground ${n(low)}`);
  if (high - h.y > 0.25) say(h.kind, h.x, h.z, `ground rises ${n(high - h.y)} above its foot`);
  if (h.y - low > 1) say(h.kind, h.x, h.z, `foot ${n(h.y - low)} above the ground`);
  if (way < -0.3) say(h.kind, h.x, h.z, `on a road, ${n(-way)} in`);
}
for (const f of FLEET) for (const k of [-12, 0, 12]) if (height(f.x + sin(f.a) * k * f.s, f.z + cos(f.a) * k * f.s, false) > WATER - 1.2) say(f.kind + " ship", f.x, f.z, "aground");

if (only !== "map") {
  const site = await serve(), { page, faults } = await visit(site, "?test&try&scale=.3&profile=phone", { context: { viewport: { width: 640, height: 360 } } });
  const live = await page.evaluate(async () => {
    window.__stop = true;
    const h = window.__hero, w = window.__world, part = (k) => h.parts.find((p) => p[k])?.[k], wait = (ms) => new Promise((f) => setTimeout(f, ms)), out = { people: [], night: [], trees: [], boats: [], items: [] };
    const run = (k, dt = 1 / 30) => {
      for (let i = 0; i < k; i++) window.__tick(dt, true);
    };
    const go = (x, z, y) => Object.assign(h, { x, z, mode: null, action: null, moves: [], feet: [y ?? 0.6, 1.5, 3, 6, 10, 16, 25, 50].map((v) => h.floor(x, z, v)).find(Number.isFinite) ?? 0 });
    part("cycle").set(12);
    go(-224, -84);
    part("country").fill(-224, -84);
    await Promise.all(["towns", "wilds"].map((k) => part(k).rush()));
    const folk = part("rakyat");
    if (!folk.bodies.length) await folk.bring();
    for (let i = 0; i < 400 && !folk.ready; i++) await wait(50);
    const spot = (o, p, when) => {
      const solid = [...w.boxes, ...w.circles].filter((s) => !s.person && Math.hypot(s.x - p.x, s.z - p.z) < 6 + (s.r ?? Math.hypot(s.hx, s.hz)));
      const hit = solid.find((s) => {
        if (!(s.y1 > p.y + 0.35 && s.y0 < p.y + 1.2)) return false;
        const dx = p.x - s.x, dz = p.z - s.z;
        if (s.r) return Math.hypot(dx, dz) < s.r + 0.05;
        const u = dx * Math.cos(s.a ?? 0) - dz * Math.sin(s.a ?? 0), v = dx * Math.sin(s.a ?? 0) + dz * Math.cos(s.a ?? 0);
        return Math.abs(u) < s.hx + 0.05 && Math.abs(v) < s.hz + 0.05;
      });
      const f = h.floor(p.x, p.z, p.y + 0.5), why = [];
      if (!Number.isFinite(f) || f < -1.2) why.push("no ground, over water");
      else if (Math.abs(f - p.y) > 0.25) why.push(`${(p.y - f).toFixed(2)} above the floor`);
      if (hit) why.push(`inside a solid at ${hit.x.toFixed(1)}, ${hit.z.toFixed(1)}`);
      if (why.length) out.people.push([o.name, p.x, p.z, why.join(", ") + when]);
    };
    for (const q of folk.people) {
      const { o, p } = q;
      go(p.x, p.z + 3, p.y + 0.5);
      part("country").fill(p.x, p.z);
      run(3);
      if (!q.road) {
        spot(o, p, "");
        continue;
      }
      const seen = out.people.length, { from, to } = o.at, level = {};
      for (let k = Math.min(from, to); k < Math.max(from, to) && out.people.length < seen + 3; k += 0.12) {
        const [x, z, a] = q.road.spot(k);
        for (const s of [1, -1]) {
          const u = x - Math.cos(a) * 0.95 * s, v = z + Math.sin(a) * 0.95 * s;
          part("country").fill(u, v);
          const y = level[s] === undefined ? Math.max(...[1, 2, 4, 7, 12, 20, 30, 45].map((b) => h.floor(u, v, b)).filter(Number.isFinite)) : h.floor(u, v, level[s] + 0.7);
          if (Number.isFinite(y) && y > -1.3) level[s] = y;
          spot(o, { x: u, z: v, y }, " while walking");
        }
      }
    }
    for (const [x, z] of [[0, 4], [-8, -40], [-10.6, -139], [-36, -47], [-22, -166], [6, -2]]) {
      go(x, z, 2.5);
      run(20);
      for (const p of [...h.parts.find((q) => q.guards)?.guards ?? [], ...h.parts.find((q) => q.household)?.household.map((q) => q.p) ?? []]) p.seen ??= spot({ name: p.name ?? "guard" }, p, "") ?? 1;
    }
    for (const o of part("hands").items) {
      const f = h.floor(o.x, o.z, o.y + 0.1);
      if (o.state === "rest" && !o.price && !o.bunch && (!Number.isFinite(f) || o.y - f > 0.4)) out.items.push([o.kind, o.x, o.z, `${(o.y - f).toFixed(2)} above the floor`]);
    }
    for (const c of part("wilds").cells.values()) for (const t of c.trees) out.trees.push([t.kind, t.x, t.z, t.y]);
    for (const b of part("towns").BOATS) out.boats.push([b.big, b.x, b.z, b.y]);
    for (const time of [2, 12]) {
      part("cycle").set(time);
      for (const [name, x, z] of [["Upeh market", -224, -86], ["Hilir", 400, -56], ["rice fields", 36, -576], ["Muar", 1290, -186], ["jungle camp", -62, -898]]) {
        go(x, z);
        part("country").fill(x, z);
        run(60);
        out.night.push([`${time}:00 ${name}`, folk.people.filter((q) => q.body && Math.hypot(q.p.x - x, q.p.z - z) < 45).map((q) => `${q.o.id} ${q.o.act ?? "walk"}`)]);
      }
    }
    return out;
  });
  for (const [who, x, z, why] of live.people) say(who, x, z, why);
  for (const [k, x, z, why] of live.items) say(k, x, z, why);
  for (const [k, x, z, y] of live.trees) {
    const g = height(x, z, true), house = HOUSES.find((o) => {
      const dx = x - o.x, dz = z - o.z, a = dx * cos(o.yaw) - dz * sin(o.yaw), b = dx * sin(o.yaw) + dz * cos(o.yaw);
      return Math.abs(a) < o.w / 2 + 0.2 && b > -o.d / 2 - 0.2 && b < o.d / 2 + o.front + 0.2;
    });
    if (g < WATER) say(k + " tree", x, z, `in water, ground ${n(g)}`);
    if (y - g > 0.5 || g - y > 0.8) say(k + " tree", x, z, `root ${n(y - g)} above the ground`);
    if (house) say(k + " tree", x, z, `inside a ${house.kind}`);
    if (road(x, z) < 0) say(k + " tree", x, z, "on a road");
  }
  for (const [big, x, z, y] of live.boats) {
    const g = height(x, z, true);
    if (g > WATER - 0.3) say(big ? "big boat" : "small boat", x, z, `ground ${n(g)}, water ${WATER}, boat ${n(y)}, shore ${n(min(shoreline(x, z), bank(x, z)))}`);
  }
  for (const [where, who] of live.night) console.log(where, who.length, who.join(", "));
  for (const f of faults) console.log("FAULT", f);
  await site.close();
}
console.log(found.length + " odd things");
for (const f of found) console.log(f);
