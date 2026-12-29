import * as THREE from "three";
import { air } from "./hours.js";
import { BED, ss, WATER } from "./map.js";
import { rng } from "./noise.js";
import { G, patch } from "./shading.js";
import { CHOP } from "./swell.js";
const { cos, floor, hypot, max, min, PI, round, sin } = Math;

function lace(size = 256) {
  const r = rng(61), d = new Uint8Array(size * size * 4), web = (n) => {
    const at = Array.from({ length: n * n }, () => [r(), r()]);
    return (x, y) => {
      const u = x / size * n, v = y / size * n, i = floor(u), j = floor(v);
      let a = 9, b = 9;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
        const c = at[((j + q + n) % n) * n + (i + p + n) % n], e = hypot(i + p + c[0] - u, j + q + c[1] - v);
        if (e < a) b = a, a = e;
        else if (e < b) b = e;
      }
      return [a, b - a];
    };
  }, one = web(8), two = web(19), three = web(41);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [a, b] = one(x, y), [, c] = two(x, y), [e] = three(x, y), o = (y * size + x) * 4;
    d[o] = 255 * (1 - min(1, b / 0.42)) ** 1.6;
    d[o + 1] = 255 * (1 - min(1, c / 0.5)) ** 1.3;
    d[o + 2] = 255 * max(0, 1 - e / 0.55);
    d[o + 3] = 255 * min(1, a);
  }
  const t = new THREE.DataTexture(d, size, size);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return t;
}

function smooth(from) {
  const { data: d, width: w } = from.image, half = THREE.DataUtils.toHalfFloat, out = new Uint16Array(w * w * 2), K = [1, 4, 6, 4, 1], mid = [new Float32Array(w * w), new Float32Array(w * w)];
  for (const [c, m] of mid.entries()) {
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 5; k++) m[y * w + x] += d[(y * w + (x + k - 2 + w) % w) * 4 + c] * K[k] / 4080;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = 0; k < 5; k++) s += m[(y + k - 2 + w) % w * w + x] * K[k] / 16;
      out[(y * w + x) * 2 + c] = half(0.502 + (s - 0.502) * 1.12);
    }
  }
  const t = new THREE.DataTexture(out, w, w, THREE.RGFormat, THREE.HalfFloatType);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return t;
}

function disc(rings = 112, spokes = 144) {
  const p = [0, 0, 0], idx = [];
  for (let i = 0; i < rings; i++) {
    const r = 0.5 * 1.0845 ** i;
    for (let j = 0; j < spokes; j++) {
      const a = (j + (i % 2) * 0.5) / spokes * 2 * PI;
      p.push(cos(a) * r, 0, sin(a) * r);
    }
  }
  const at = (i, j) => 1 + i * spokes + (j + spokes) % spokes;
  for (let j = 0; j < spokes; j++) idx.push(0, at(0, j + 1), at(0, j));
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < spokes; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1);
    i % 2 ? idx.push(a, b, d, a, d, c) : idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3));
  g.setIndex(idx);
  return g;
}

function floorMap(n) {
  const t = new THREE.DataTexture(new Uint16Array(n * n * 2).fill(THREE.DataUtils.toHalfFloat(BED)), n, n, THREE.RGFormat, THREE.HalfFloatType);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  return t;
}

export function sea(S, river) {
  const maps = [floorMap(161), floorMap(153), floorMap(139)], half = THREE.DataUtils.toHalfFloat;
  G.uFoam.value = lace();
  G.uWaterF.value = smooth(G.uWaterN.value);
  [G.uBedA.value, G.uBedB.value, G.uBedC.value] = maps;
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), "sea", { mirror: S.waterMirror, shade: 0.5, ...CHOP }), o = new THREE.Mesh(disc(), mat);
  o.frustumCulled = o.visible = false;
  S.scene.add(o);
  S.hideInWater.push(o);
  S.hideInDeck.push(o);
  return {
    o,
    chart(i, n, x0, z0, s, at, mud) {
      const d = maps[i].image.data;
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
        const o = (j * n + k) * 2;
        d[o] = half(max(BED, min(6, at(k, j))));
        d[o + 1] = half(mud(k, j));
      }
      maps[i].needsUpdate = true;
      G.uBedP.value[i].set(x0, z0, 1 / (s * n), 0.5 / n);
    },
    step(p, wide, out) {
      G.uSwell.value = wide ? air.clear ? 1 : 0.8 * ss(4, 60, out) : 0;
      o.visible = wide;
      S.water.visible = river.visible = !wide;
      if (wide) o.position.set(round(p.x / 2) * 2, WATER, round(p.z / 2) * 2);
    }
  };
}
