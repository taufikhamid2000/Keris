import * as THREE from "three";
import { air } from "./hours.js";
import { P } from "./profile.js";
import { mat4 } from "./kit.js";
import { AISLES, bank, beyond, chance, height, HILL, EAST, jungle, MAP, mapped, noise, plotAt, road, shoreline, ss, village } from "./map.js";
import { taken } from "./plan.js";
import { banana, coconut, emblica, keladi, lalang, pandan, pinang, shrub } from "./plants.js";
import { pause } from "./load.js";
import { plant } from "./shading.js";
import { Crop, pictures } from "./stage.js";
import { buluh, dusun, nipah, nyiur, rimba, tualang } from "./trees.js";
const { floor, hypot, max, min } = Math, CELL = 48, STEP = 6.4, TUFT = 2.9, NEAR = 26, MID = 92;

const KINDS = {
  nyiur1: { make: () => nyiur(3, 11.6, 2.3), r: 0.17 }, nyiur2: { make: () => nyiur(8, 9.4, 1.1), r: 0.17 }, nyiur3: { make: () => nyiur(5, 13.4, 3.1), r: 0.17 },
  pinang: { make: () => pinang(4, 7.2), r: 0.09 }, pisang1: { make: () => banana(3), r: 0.12 }, pisang2: { make: () => banana(5, { fruit: true }), r: 0.12 },
  nipah: { make: () => nipah(5), r: 0.3 }, buluh: { make: () => buluh(7), r: 0.7 }, rimba1: { make: () => rimba(1), r: 0.32 }, rimba2: { make: () => rimba(2), r: 0.32 },
  tualang: { make: () => tualang(3), r: 0.85 }, dusun1: { make: () => dusun(1), r: 0.22 }, dusun2: { make: () => dusun(5), r: 0.22 }, melaka: { make: () => emblica(1400), r: 0.16 }
};
const NAMES = Object.keys(KINDS), pick = (list, h) => list[min(list.length - 1, floor(h * list.length))];
const PALM = ["nyiur1", "nyiur2", "nyiur3"], WOOD = ["rimba1", "rimba2", "rimba1", "rimba2", "rimba1", "tualang", "buluh", "rimba2", "pinang"], FRUIT = ["dusun1", "dusun2"], YARD = ["nyiur1", "nyiur2", "pinang", "pisang1", "pisang2", "dusun1", "pinang", "nyiur2", "pisang1", "dusun2"];

function grows(x, z, i, j) {
  if (beyond(x, z) < 3.5 || !mapped(x, z, 3)) return null;
  const h = chance(i, j), q = chance(i + 11, j + 5), d = shoreline(x, z);
  if (d < 2.5) return null;
  const b = bank(x, z), w = min(d, b);
  if (w < 0.6 || taken(x, z, 2.2) || AISLES.some(({ line }) => line.far(x, z, 2) < 2)) return null;
  const J = jungle(x, z);
  if (h < J * 0.94) return w > 2 && road(x, z, 5) > (q > 0.55 && q < 0.67 ? 3 : 1.7) ? pick(WOOD, q) : null;
  if (b < 7.5) return z < -178 && h < 0.42 * ss(0.05, 0.3, noise(x * 0.02, z * 0.02) + 0.35) && road(x, z, 7) > 5 ? "nipah" : null;
  if (w < 3.5 || plotAt(x, z) || road(x, z, 4) < 2) return null;
  const v = village(x, z), hill = hypot(x - HILL.x, z - HILL.z) / HILL.r;
  if (v > 0.05) return h < 0.2 * v + 0.02 ? pick(YARD, q) : null;
  if (d < 52 && h < 0.34 * ss(-0.25, 0.35, noise(x * 0.018, z * 0.03)) + 0.03) return pick(PALM, q);
  if (hill < 1) return h < 0.012 + 0.07 * ss(0.1, 0.5, noise(x * 0.03, z * 0.03)) * ss(0.35, 0.8, hill) ? q < 0.6 ? "melaka" : pick(FRUIT, q) : null;
  const g = noise(x * 0.013 + 4, z * 0.013);
  if (h < 0.3 * ss(0.22, 0.6, g)) return q < 0.18 ? "buluh" : q < 0.42 ? pick(PALM, chance(i, j + 9)) : q < 0.55 ? "melaka" : pick(FRUIT, chance(i + 2, j));
  return h < 0.014 ? q < 0.35 ? "melaka" : q < 0.6 ? pick(PALM, chance(i, j + 9)) : pick(FRUIT, q) : null;
}

export async function loadWilds({ renderer, S, world }) {
  const { land } = S, group = new THREE.Group(), leafy = land.own(plant({ shade: 1 })), ferny = land.dress(S.kit.goods.ferna[0].mat), cells = new Map(), crops = {}, tufts = {};
  group.visible = false;
  group.userData.own = true;
  S.hideInDeck.push(group);
  const seed = (x, z) => {
    const k = floor(x / CELL) * 8192 + floor(z / CELL);
    let c = cells.get(k);
    if (c) return c;
    cells.set(k, c = { i: floor(x / CELL), j: floor(z / CELL), trees: [], low: null, solid: false });
    const x0 = c.i * CELL, z0 = c.j * CELL;
    if (x0 > (z0 + CELL > EAST.z ? EAST.x : MAP.x1) || x0 + CELL < MAP.x0 || z0 < MAP.z0 - CELL || z0 > MAP.z1) return c;
    for (let i = Math.ceil(x0 / STEP); i * STEP < x0 + CELL; i++) for (let j = Math.ceil(z0 / STEP); j * STEP < z0 + CELL; j++) {
      const a = chance(i + 5, j + 17), b = chance(i + 23, j + 2), px = (i + (a - 0.5) * 0.86) * STEP, pz = (j + (b - 0.5) * 0.86) * STEP, kind = grows(px, pz, i, j);
      if (!kind) continue;
      const g = 0.86 + 0.28 * chance(i + 31, j), s = 0.82 + 0.4 * chance(i, j + 31);
      c.trees.push({ kind, pic: NAMES.indexOf(kind), x: px, y: height(px, pz, false) - 0.06, z: pz, s, yaw: a * 6.28, a, b, c: [g, g, g * 0.96] });
    }
    return c;
  };
  const line = {};
  const firm = (c) => {
    if (c.solid) return;
    c.solid = true;
    for (const t of c.trees) {
      const { r } = KINDS[t.kind], bends = line[t.kind], m = bends && mat4([t.x, t.y, t.z], t.yaw, t.s);
      if (!bends) land.solid.add("circles", { x: t.x, z: t.z, r: r * t.s, y0: t.y - 1, y1: t.y + (t.kind === "nipah" ? 1.2 : 5) * t.s });
      else {
        const p = bends.map((v) => v.clone().applyMatrix4(m));
        for (let i = 1; i < p.length; i++) land.solid.add("circles", { x: (p[i - 1].x + p[i].x) / 2, z: (p[i - 1].z + p[i].z) / 2, r: r * t.s * (1.2 - 0.14 * i), y0: p[i - 1].y, y1: p[i].y });
      }
    }
  };
  const brush = (c) => {
    if (c.low) return c.low;
    c.low = [];
    const x0 = c.i * CELL, z0 = c.j * CELL;
    for (let i = Math.ceil(x0 / TUFT); i * TUFT < x0 + CELL; i++) for (let j = Math.ceil(z0 / TUFT); j * TUFT < z0 + CELL; j++) {
      const a = chance(i + 41, j + 3), b = chance(i + 7, j + 43), x = (i + a - 0.5) * TUFT, z = (j + b - 0.5) * TUFT, h = chance(i + 2, j + 61), q = chance(i + 53, j);
      if (beyond(x, z) < 2) continue;
      const d = shoreline(x, z), w = d < 3 ? d : min(d, bank(x, z));
      if (w < 3.2 || plotAt(x, z) || road(x, z, 2) < 0.9 || taken(x, z, 0.5)) continue;
      const J = jungle(x, z), v = village(x, z), g = noise(x * 0.05, z * 0.05);
      let kind = null;
      if (h < 0.72 * J) kind = pick(["fern", "keladi", "fern", "fern", "shrub", "fern", "pandan", "fern"], q);
      else if (v > 0.3) kind = h < 0.09 ? pick(["ixora", "raya", "keladi", "pandan", "fern"], q) : null;
      else if (h < 0.05 + 0.3 * ss(0.1, 0.55, g)) kind = pick(["lalang", "lalang", "fern", "lalang", "shrub", "lalang", "ixora"], q);
      if (!kind) continue;
      const k = 0.8 + 0.4 * b;
      c.low.push({ kind, x, y: height(x, z, true) - 0.03, z, s: (kind === "fern" ? 1.6 : kind === "lalang" ? 1.6 : 1) * (0.75 + 0.6 * a), yaw: q * 6.28, c: [k, k, k * 0.95] });
    }
    return c.low;
  };
  let photo = null, ready = false, called = false, at = null, job = null, last = "";
  const grow = async () => {
    called = true;
    const shapes = [];
    for (const k of NAMES) {
      const full = KINDS[k].make(), low = full.userData.low();
      if (full.userData.line) line[k] = full.userData.line;
      crops[k] = { near: new Crop(group, [{ geo: full, mat: leafy }], floor(14 * P.green), { cast: true, name: k }), mid: new Crop(group, [{ geo: low, mat: leafy }], P.trees, { cast: true, name: k }) };
      shapes.push(low);
      await pause();
    }
    for (const [k, geo, mat] of [["fern", S.kit.goods.ferna[0].geo, ferny], ["keladi", keladi(2), leafy], ["pandan", pandan(2), leafy], ["lalang", lalang(5), leafy], ["shrub", shrub(9, { size: 0.75, leaf: 0.12, wide: 0.06 }), leafy], ["ixora", shrub(4, { bloom: "ixora" }), leafy], ["raya", shrub(6, { size: 0.85, leaf: 0.13, wide: 0.085, tint: [0.06, 0.15, 0.025], bloom: "raya", blooms: 11, count: 420 }), leafy]]) {
      const low = geo.userData.low?.();
      tufts[k] = { near: new Crop(group, [{ geo, mat }], floor((low ? 26 : 90) * P.green), { cast: !!low && k !== "lalang", name: k }), mid: low ? new Crop(group, [{ geo: low, mat }], floor(90 * P.green), { name: k }) : null, reach: (low ? 11 : 26) * P.green };
      await pause();
    }
    photo = pictures(renderer, shapes, land.haze);
    group.add(photo.all);
    job = { i: Math.floor(MAP.x0 / CELL), j: Math.floor(MAP.z0 / CELL) };
    ready = true;
  };
  const survey = (ms) => {
    const until = performance.now() + ms, iMax = floor(EAST.x / CELL), jMax = floor(MAP.z1 / CELL);
    while (job && performance.now() < until) {
      seed((job.i + 0.5) * CELL, (job.j + 0.5) * CELL);
      if (++job.j <= jMax) continue;
      job.j = floor(MAP.z0 / CELL);
      if (++job.i <= iMax) continue;
      photo.lay([...cells.values()].flatMap((c) => c.trees));
      at = null;
      job = null;
    }
  };
  const deal = (p) => {
    at = [p.x, p.y, p.z];
    const near = {}, mid = {}, all = [], low = {}, lower = {};
    for (let i = floor((p.x - MID) / CELL); i <= floor((p.x + MID) / CELL); i++) for (let j = floor((p.z - MID) / CELL); j <= floor((p.z + MID) / CELL); j++) {
      const c = seed((i + 0.5) * CELL, (j + 0.5) * CELL), u = max(i * CELL - p.x, 0, p.x - (i + 1) * CELL), v = max(j * CELL - p.z, 0, p.z - (j + 1) * CELL), e = hypot(u, v);
      if (e < 60) firm(c);
      for (const t of c.trees) {
        t.d = hypot(t.x - p.x, t.y - p.y, t.z - p.z);
        if (t.d < MID * 1.08) all.push(t);
      }
      if (e < 40 * P.green + 4) for (const t of brush(c)) {
        const d = hypot(t.x - p.x, t.y - p.y, t.z - p.z), { mid: m, reach } = tufts[t.kind];
        if (d < reach) (low[t.kind] ??= []).push(t);
        else if (m && d < 40 * P.green) (lower[t.kind] ??= []).push(t);
      }
    }
    all.sort((a, b) => a.d - b.d);
    const cut = all.length > P.trees ? min(MID, all[P.trees].d / 1.07) : MID;
    for (const t of all) {
      if (t.d > cut * (0.93 + 0.14 * t.a)) continue;
      const n = near[t.kind] ??= [];
      if (t.d < NEAR * P.green && n.length < floor(14 * P.green)) n.push(t);
      else (mid[t.kind] ??= []).push(t);
    }
    photo.mat.uniforms.uCut.value = cut;
    photo.thin(p);
    for (const k of NAMES) crops[k].near.show(near[k] ?? []), crops[k].mid.show(mid[k] ?? []);
    for (const k in tufts) tufts[k].near.show(low[k] ?? []), tufts[k].mid?.show(lower[k] ?? []);
    const key = Object.values(near).flat().map((t) => t.x | 0).sort().join();
    if (key !== last) last = key, S.sun.due = true;
  };
  let clock = 0;
  return {
    groups: [group],
    see: [group],
    wilds: { cells, crops, tufts, get ready() {
      return ready && !job;
    }, async rush() {
      if (!called) await grow();
      while (!ready) await pause();
      survey(1e4);
      at = null;
    } },
    update(hero, cam, dt) {
      const p = cam.position;
      clock += dt;
      if (!called && (clock > 6 || p.z < -14 || air.clear > 0)) grow().catch((e) => console.error(e));
      if (!ready) return;
      if (job) survey(world.away > 0 || air.clear ? 5 : 2);
      group.visible = land.shown();
      if (group.visible && (!at || hypot(p.x - at[0], p.y - at[1], p.z - at[2]) > 3.5)) deal(p);
    }
  };
}
