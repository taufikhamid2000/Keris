import * as THREE from "three";
import { air } from "./hours.js";
import { GB, mat4 } from "./kit.js";
import { G, patch, plant } from "./shading.js";
import { claim, yieldUp } from "./lend.js";
import { LAMPS } from "./scene.js";
import { soil } from "./land.js";
import { box, carved, dot } from "./istana.js";
import { CX, CZ, F, GATE, H, into, KX, level, LV, many, mason, N, out, POST, SPOKE, TH, TOP, TX, TZ } from "./mason.js";
import { beduk, books, mats, mihrab, mimbar, plinth, posts, roof, walls } from "./prayer.js";
import { fence, lawn, menara, planting, pool, trees, well } from "./courtyard.js";
import { jemaah } from "./jemaah.js";
import { mix, ss } from "./sums.js";
const { min, max, abs, hypot, PI } = Math, V3 = THREE.Vector3;

function materials(base) {
  const fogK = { value: 1 };
  const misty = (m) => {
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      f(s);
      s.uniforms.uFogK = fogK;
    };
    return m;
  }, skin = (over, kind = "prop", o = { shade: 1 }) => misty(patch(Object.assign(base.clone(), over), kind, o));
  const [cm, cn, ca] = carved(), white = dot(255, 255, 255), flatN = dot(128, 128, 255), solid = dot(255, 255, 255);
  cm.colorSpace = white.colorSpace = THREE.SRGBColorSpace;
  const wood = { map: G.uDetD.value, normalMap: G.uDetN.value }, carve = { map: cm, normalMap: cn, roughnessMap: ca, metalnessMap: ca, aoMap: ca }, plain = { map: white, normalMap: flatN, roughnessMap: solid, metalnessMap: solid, aoMap: solid };
  const warm = [0.42, 0.18, 0.06], M = {
    roof: skin({ color: new THREE.Color(0.56, 0.46, 0.4), normalScale: new THREE.Vector2(0.6, 0.6) }, "thatch"),
    under: skin({ color: new THREE.Color(0.56, 0.46, 0.4) }, "thatch", { shade: 1, glow: [0.3, 0.12, 0.035] }),
    wood: skin({ ...wood }),
    carve: skin({ ...carve }),
    stone: skin({ ...plain, roughness: 0.95 }),
    gold: skin({ ...plain, color: new THREE.Color(1, 0.62, 0.2), metalness: 0.7, roughness: 0.4 }, "prop", { shade: 1, glow: [0.05, 0.05, 0.05] }),
    leaf: skin({ ...plain, roughness: 0.6 }, "leaf"),
    plant: misty(plant({ shade: 1 })),
    water: skin({ ...plain, color: new THREE.Color(0.02, 0.035, 0.038), metalness: 0, roughness: 0.06 }),
    hall: skin({ ...wood, roughness: 0.8 }, "prop", { shade: 1, glow: warm }),
    hallCarve: skin({ ...carve }, "prop", { shade: 1, glow: warm }),
    cloth: skin({ ...plain, normalMap: base.normalMap, roughness: 0.95 }, "prop", { shade: 1, glow: warm }),
    earth: misty(soil(patch)),
    boards: skin({ ...wood, roughness: 0.6 }, "prop", { shade: 1, glow: [0.13, 0.055, 0.016] })
  };
  return { M, misty, fogK };
}

function lamps({ A, C, M, beam, body, post, r, see }, lamp) {
  const list = [[0, F + 4.5, 0, 2.4, 1.7, 52, F + 9], [-3.4, F + 3, -5.4, 1.5, 1.3, 30, F + 5.3], [1.35, F + 3.05, -6.2, 1.3, 1.3, 26, F + 5], [-3.4, F + 3.1, 3.4, 1.6, 1.4, 34, F + 5.4], [3.6, F + 3.1, 0.6, 1.6, 1.4, 34, F + 5.4], [3.4, F + 2.05, 8.9, 1.4, 1.5, 26, F + 2.95], [-3.4, F + 2.05, 8.9, 1.4, 1.5, 26, F + 2.95], [0, F + 1.75, 11.9, 1.3, 1.6, 24, F + 2.2], [1.05, 1.65, GATE + 0.9, 1.35, 1.6, 22, 2.2], [-1.05, 1.65, GATE + 0.9, 1.35, 1.6, 22, 2.2], [KX + 1.3, 1.75, 9.4, 1.3, 1.5, 20, 2.3], [TX - 0.6, TOP + 1.65, TZ + 1.6, 1.4, 1.9, 22, TOP + 2.3], [TX - TH - 0.55, 2.1, TZ + 2.5, 1.35, 1.5, 20, 2.5]];
  const stakes = [[-5.6, 19.8, 1], [3.1, 25.1, -1]];
  for (const [x, z, s] of stakes) {
    const y = level(x, z);
    box(A.wood, x, y + 1.15, z, 0.15, 2.9, 0.15, POST);
    box(A.wood, x + s * 0.24, y + 2.5, z, 0.7, 0.09, 0.09, POST);
    post(x, z, 0.12, y - 1, y + 2.6);
    list.push([x + s * 0.48, y + 1.98, z, 1.3, 1.5, 20, y + 2.5]);
  }
  beam(A.wood, [TX - TH, 2.52, TZ + 2.3], [TX - TH - 0.7, 2.52, TZ + 2.5], 0.09, 0.09, POST);
  for (const s of [-1, 1]) beam(A.wood, [s * 1.05, 2.22, GATE], [s * 1.05, 2.22, GATE + 1], 0.09, 0.09, POST);
  const frame = new GB(), iron = [0.3, 0.22, 0.17];
  for (const [a, b] of SPOKE) box(frame, a * 0.085, 0.14, b * 0.085, 0.02, 0.28, 0.02, iron);
  for (const [y, w, h] of [[-0.005, 0.23, 0.035], [0.285, 0.23, 0.03], [0.33, 0.15, 0.07]]) box(frame, 0, y, 0, w, h, w, iron);
  for (const [x, y, z, k, , , top] of list) box(C.hall, x, (y + 0.36 * k + top) / 2, z, 0.022, max(0.02, top - y - 0.36 * k), 0.022, [0.4, 0.3, 0.2]);
  const hung = list.map(([x, y, z, k]) => mat4([x, y, z], r() * 3, k)), glass = lamp.find((o) => /glass/.test(o.mat.name));
  see.push(many(body, frame, M.wood, hung), many(body, glass.geo, glass.mat, hung));
  const lights = list.map(([x, y, z, k, glow, power]) => {
    const [wx, wz] = out(x, z);
    return { p: new V3(wx, LV + y + 0.15 * k, wz), glow, full: power };
  });
  LAMPS.push(...lights);
  return lights;
}

function lending(lights) {
  let home = null;
  const release = () => {
    for (const l of lights) l.light = null;
    for (const { l, light, reach } of home) {
      l.light = light;
      l.power = 0;
      light.position.copy(l.p);
      light.distance = reach;
    }
    home = null;
    yieldUp(release);
  };
  const borrow = (hero) => {
    if (!home) {
      claim(release);
      home = LAMPS.filter((l) => l.light).map((l) => ({ l, light: l.light, reach: l.light.distance }));
      for (const { l, light } of home) {
        l.light = null;
        light.distance = 13;
      }
    }
    for (const l of lights) l.near = hypot(l.p.x - hero.x, (l.p.y - hero.feet - 2) * 0.8, l.p.z - hero.z);
    const lent = [...lights].sort((a, b) => a.near - b.near).slice(0, home.length + 1), edge = lent.pop().near;
    for (const l of lights) if (l.light && !lent.includes(l)) l.light = null;
    const free = home.map((h) => h.light).filter((o) => !lent.some((l) => l.light === o));
    for (const l of lent) {
      l.light ??= free.pop();
      l.light.position.copy(l.p);
      l.power = l.full * min(1, max(0, edge - l.near) / 2.5);
    }
  };
  return (hero, near) => {
    if (near) borrow(hero);
    else if (home) release();
  };
}

export async function loadMasjid({ renderer, S, world, folk }) {
  const { M, misty, fogK } = materials(S.kit.mats.thatch);
  (S.fogs ??= []).push(fogK);
  const outer = new THREE.Group(), root = new THREE.Group(), land = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group(), see = [];
  body.position.set(CX, LV, CZ);
  body.rotation.y = PI / 2;
  body.add(inner);
  root.add(land, body);
  outer.add(root);
  outer.visible = false;
  const b = { ...mason(world), M, see, body, inner, land }, { A, C } = b;
  for (const make of [roof, walls, plinth, posts, mihrab, mimbar, mats, books, beduk, pool, well, fence, menara, trees]) make(b);
  const grass = lawn(b, misty);
  planting(b, S.kit.goods, misty);
  const lend = lending(lamps(b, S.kit.lamp));
  for (const [k, gb] of Object.entries(A)) many(body, gb, M[k]);
  for (const [k, gb] of Object.entries(C)) see.push(many(inner, gb, M[k]));

  const people = await jemaah({ renderer, world, folk, outer, see }, b), bodies = people.men.flatMap((h) => h.m.meshes);
  S.hideInDeck.push(root, ...bodies);
  S.hideInWater.push(root, ...bodies);
  let within = 0;
  return {
    groups: [outer],
    see,
    update(hero, cam, dt) {
      const [lx, lz] = into(hero.x, hero.z), near = hypot(cam.position.x - CX - 3, cam.position.z - CZ);
      outer.visible = near < 60 * air.reach && (cam.position.z < -14 || air.clear > 0);
      const mine = hero.x < -29.8 && hero.z < -33 && hero.z > -61.5 && cam.position.z < -29.5 && !(world.away > 0.5);
      lend(hero, mine);
      people.step(hero, mine, dt);
      if (!outer.visible) return;
      grass.at(cam);
      inner.visible = near < 34;
      people.show(cam, dt);
      const inside = abs(lx) < H && lz < H + 0.3 && lz > N && hero.feet > LV + F - 0.3 && hero.feet < LV + 5;
      within += (+inside - within) * min(1, dt * 2.2);
      S.sun.intensity *= 1 - 0.9 * within;
      S.scene.environmentIntensity *= 1 - 0.5 * within;
      fogK.value = air.clear ? 1 : mix(mix(mix(0.42, 1, ss(16, 40, near)), 5, ss(46, 58, near)), 0.14, within);
    }
  };
}
