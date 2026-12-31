import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4, rope, thatch } from "./kit.js";
import { ground } from "./land.js";
import { loadHero } from "./hero.js";
import { reacting } from "./poses.js";
import { LAMPS } from "./scene.js";
import { say } from "./words.js";
const V3 = THREE.Vector3, { min, max, abs, hypot } = Math;
const X = -3.2, Z = -41.5, HX = 1.15, HZ = 1.35, F = 0.28, Y = ground(X, Z), GUARD = [-5, -40.05];
export const LOCKUP = { x: X, z: Z, y: Y, door: [X - HX - 0.95, Z + 0.1], cell: [X + 0.1, Y + F, Z], guard: GUARD };
export const CREEP = { out: [X + HX + 0.75, Z + 0.45], in: [X + 0.3, Z + 0.3] };

export function neighbour(folk, m, { who, x, z, y, a, name, lines }) {
  const circle = { x, z, r: 0.24, y0: y, y1: y + 1.6, person: true };
  m.group.position.set(x, y, z);
  m.group.rotation.y = a;
  const p = { ...folk.list[0], who, crew: false, m, x, z, y, a, circle, home: { x, z }, body: reacting(m.group, m.bone), away: new V3(0, 0, 1), step: null, n: 0, tall: 1.5, name: say(name), lines: lines.map(say) };
  folk.list.push(p);
  return p;
}

export async function loadLockup({ renderer, S, world, folk }) {
  const { pier, goods, lamp, mats } = S.kit, mist = { value: 5 }, group = new THREE.Group(), near = new THREE.Group();
  const own = (m) => {
    const c = m.clone();
    c.onBeforeCompile = (s, r) => {
      m.onBeforeCompile(s, r);
      s.uniforms.uFogK = mist;
    };
    c.customProgramCacheKey = m.customProgramCacheKey;
    return c;
  };
  const add = (geo, mat, m = new THREE.Matrix4(), cast = true, to = group) => {
    const o = new THREE.InstancedMesh(geo, mat, 1);
    o.setMatrixAt(0, m);
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.castShadow = cast;
    o.receiveShadow = true;
    o.computeBoundingSphere();
    to.add(o);
    return o;
  };
  const poles = new GB(), trim = new GB(), straw = new GB(), cord = new GB(), logs = new GB(), top = (x) => Y + 2.95 - abs(x - X) * 0.52;
  const pole = (n, a, b, k, tint = [0.6, 0.54, 0.47], roll = 0) => pier.pole(poles, n, [X + a[0], Y + a[1], Z + a[2]], [X + b[0], Y + b[1], Z + b[2]], k, tint, roll);
  const H = 2.28, dark = [0.5, 0.45, 0.4];
  for (const x of [-HX, HX]) for (const z of [-HZ, HZ]) pole("p1", [x, -0.7, z], [x, H, z], 1.15, [0.66, 0.6, 0.53], x + z);
  for (let i = 0, y = 0.12; y < H - 0.05; y += 0.19, i++) {
    const t = i % 3 ? dark : [0.62, 0.55, 0.48];
    if (i > 3) pole("sq" + i % 2, [HX, y, -HZ - 0.16], [HX, y, HZ + 0.16], 0.92, t);
    else {
      pole("sq" + i % 2, [HX, y, -HZ - 0.16], [HX, y, 0.06], 0.92, t);
      pole("sq" + i % 2, [HX, y, 0.84], [HX, y, HZ + 0.16], 0.92, t);
      pier.pole(logs, "sq" + i % 2, [0, y - 0.4, -0.37], [0.012 * i, y - 0.4, 0.37], 0.92, [0.86, 0.74, 0.58]);
    }
    for (const z of [-HZ, HZ]) pole("sq" + (i + 1) % 2, [-HX - 0.16, y + 0.09, z], [HX + 0.16, y + 0.09, z], 0.92, t);
  }
  for (const y of [0.16, 1.2, 2.16]) pole("sq0", [-HX, y, -HZ - 0.1], [-HX, y, HZ + 0.1], 0.95, [0.62, 0.55, 0.48]);
  for (let z = -HZ + 0.17; z < HZ - 0.05; z += 0.165) pole("p2", [-HX, 0.1, z], [-HX, 2.2, z], 0.42, [0.74, 0.68, 0.6], z * 9);
  for (const z of [-0.45, 0.55]) pole("p0", [-HX - 0.07, 0, z], [-HX - 0.07, 2.2, z], 0.62, [0.7, 0.63, 0.55]);
  for (const y of [0.55, 1.7]) pole("sq1", [-HX - 0.1, y, -0.45], [-HX - 0.1, y, 0.55], 0.55, [0.8, 0.72, 0.62]);
  pole("sq0", [-HX - 0.2, 1.05, -0.72], [-HX - 0.2, 1.05, 0.82], 0.7, [0.95, 0.85, 0.72]);
  for (let i = 0; i < 12; i++) {
    const { size } = pier.planks.isl[i % pier.planks.isl.length], g = 0.55 + i % 4 * 0.06;
    pier.plank(trim, i, mat4([X, Y + F, Z - HZ + 0.12 + i * 0.224], i % 2 ? Math.PI : 0, [(HX * 2 + 0.1) / size.x, 1, 0.22 / size.z]), [g, g * 0.92, g * 0.82]);
  }
  for (const s of [-1, 1]) thatch(straw, straw, pier, poles, { eave: [X + s * (HX + 0.55), top(X + HX + 0.55)], ridge: [X, top(X)], z0: Z - HZ - 0.45, z1: Z + HZ + 0.45, seed: 91 + s, lod: 0.45 });
  world.roofs.push({ x0: X - HX - 0.55, x1: X + HX + 0.55, z0: Z - HZ - 0.45, z1: Z + HZ + 0.45, h: top });
  for (const s of [-1, 1]) {
    world.boxes.push({ x: X + s * HX, z: Z, hx: 0.12, hz: HZ + 0.12, a: 0, y0: Y - 0.4, y1: Y + 2.2 });
    world.boxes.push({ x: X, z: Z + s * HZ, hx: HX, hz: 0.12, a: 0, y0: Y - 0.4, y1: Y + 2.2 });
  }
  world.floors.push({ x0: X - HX, x1: X + HX, z0: Z - HZ, z1: Z + HZ, y: Y + F });
  const at = new V3(X - HX - 0.42, Y + 1.72, Z + HZ - 0.12);
  rope(cord, [[at.x, at.y + 0.7, at.z], [at.x, at.y + 0.4, at.z]], 0.009);
  const skins = Object.fromEntries(Object.entries(mats).map(([k, m]) => [k, own(m)]));
  add(poles.build(), skins.pole);
  add(trim.build(), skins.trim);
  add(straw.build(), skins.thatch);
  const stuck = add(logs.build(), skins.pole);
  (world.loose ??= {}).log = (k) => {
    stuck.setMatrixAt(0, mat4([X + HX + 0.03 + k * 0.42, Y + 0.4 - k * 0.3, Z + 0.45], 0.05 + k * 0.3, 1, 0, -k * 1.1));
    stuck.instanceMatrix.needsUpdate = true;
  };
  world.loose.log(0);
  stuck.computeBoundingSphere();
  add(cord.build(), skins.rope, void 0, false);
  for (const { geo, mat } of lamp) add(geo, own(mat), mat4([at.x, at.y - 0.18, at.z], 0.4, 1.1), false);
  LAMPS.push({ p: at, glow: 1.1, power: 0, full: 0 });
  const put = (k, x, z, ry, s, y = ground(x, z)) => add(goods[k][0].geo, own(goods[k][0].mat), mat4([x, y, z], ry, s), true, near);
  put("crate", X - HX - 0.42, Z - HZ + 0.05, 1.5, 0.95);
  put("jar", X - HX - 0.4, Z - HZ + 0.72, 1, 1.5);
  world.boxes.push({ x: X - HX - 0.42, z: Z - HZ + 0.05, hx: 0.38, hz: 0.19, a: 1.5, y0: Y - 0.1, y1: Y + 0.33 });
  for (const [k, x, z, a, n, r, h] of [["jar", -9.4, -46.3, 2, 1.5, 0.2, 0.5], ["crate", -8.4, -46, 0.4, 0.95, 0.3, 0.33], ["crate", -12.9, -35.9, 1.2, 1.1, 0.34, 0.38], ["basket", -11.3, -36, 0.5, 1.9, 0.24, 0.4], ["basket", -5.9, -34.9, 1.1, 1.8, 0.24, 0.4]]) {
    const y = ground(x, z);
    put(k, x, z, a, n, y);
    if (k === "crate") world.boxes.push({ x, z, hx: 0.4 * n, hz: 0.2 * n, a, y0: y - 0.1, y1: y + h });
    else world.circles.push({ x, z, r, y0: y - 0.1, y1: y + h });
  }
  world.circles.push({ x: X - HX - 0.4, z: Z - HZ + 0.72, r: 0.165, y0: Y - 0.1, y1: Y + 0.46 });
  const [sx, sz] = [-7.7, -36.65], fruit = new GB();
  for (const [x, z, n] of [[sx - 0.52, sz + 0.5, 4], [sx + 0.55, sz + 0.42, 3]]) {
    const y = ground(x, z);
    put("basket", x, z, n, 2.1, y);
    world.circles.push({ x, z, r: 0.26, y0: y - 0.1, y1: y + 0.42 });
    for (let i = 0; i < n * 7; i++) {
      const b = Math.floor(i / 7), a = b * 1.7 + n, t = 0.8 + (i * 7 % 5) * 0.09;
      fruit.add(new THREE.TorusGeometry(0.13, 0.024, 6, 9, 1.5), mat4([x + Math.cos(a) * 0.09, y + 0.3 + b * 0.035, z + Math.sin(a) * 0.09], a + (i % 7 - 3) * 0.24, 1, 0.35), { tint: [2.5 * t, 2.1 * t, 0.5 * t] });
    }
  }
  add(fruit.build(), skins.thatch, void 0, true, near);
  group.add(near);
  S.hideInDeck.push(...group.children, ...near.children);
  S.hideInWater.push(...group.children, ...near.children);

  const m = await loadHero(renderer, { dir: "people/awang/" });
  m.mats.cloth.color.setRGB(0.42, 0.5, 0.72);
  m.mats.skin.color.multiply(new THREE.Color(0.86, 0.8, 0.76));
  const officer = neighbour(folk, m, { who: "officer", x: GUARD[0], z: GUARD[1], y: ground(...GUARD), a: -1.9, name: "Hang Wan, the Temenggung’s officer", lines: ["The Temenggung keeps the peace in this port. I keep his door.", "If you catch a thief, bring him to me. No beating. That is what the law is for.", "The Laws of Melaka are written down, so a rich man and a poor man can both ask what they say."] });
  LOCKUP.officer = officer;
  const w = await loadHero(renderer, { dir: "people/suri/", skin: "people/skin_f", bumps: 0.25 });
  w.mats.cloth.color.setRGB(0.62, 0.95, 0.6);
  w.mats.skin.color.multiply(new THREE.Color(0.9, 0.84, 0.8));
  neighbour(folk, w, { who: "som", x: sx, z: sz, y: ground(sx, sz), a: 0.1, name: "Mak Som, fruit seller", lines: ["Sweet bananas. The monkeys have had the rest.", "Everyone here shares. That is why a thief makes us all so angry."] });
  const update = (hero, cam) => {
    const z = cam.position.z, k = min(1, max(0, (-1 - z) / 11)), d = hypot(cam.position.x - X, z - Z);
    mist.value = 1 + 6 * (1 - k) ** 2;
    group.visible = (z < -1 || air.clear > 0) && d < 48 * air.reach;
    near.visible = d < 22 * air.reach;
  };
  return { groups: [group, m.group, w.group], see: [...m.see, ...w.see], update, lockup: LOCKUP };
}
