import * as THREE from "three";
import { G, INHULL, patch } from "./shading.js";
import { HEAVE } from "./swell.js";
const { abs, cos, hypot, max, min, sin } = Math, COLS = 9, ROWS = 96;

export function wake(S, { wide = 1, life = 10, from = 1.7 } = {}) {
  const V = COLS * ROWS, pos = new Float32Array(V * 3), foam = new Float32Array(V * 4), wd = new Float32Array(V), nor = new Float32Array(V * 3), idx = [], g = new THREE.BufferGeometry(), v = new THREE.Vector3();
  for (let i = 0; i < V; i++) nor[i * 3 + 1] = 1;
  for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < COLS - 1; j++) {
    const a = i * COLS + j;
    idx.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS);
  }
  for (const [k, a, n] of [["position", pos, 3], ["normal", nor, 3], ["foam", foam, 4], ["wd", wd, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -60 }), "wake", {
    shade: 0.5, vertPars: "attribute vec4 foam; attribute float wd; varying vec4 vFoam; varying float vWide; uniform float uTime;" + HEAVE, fragPars: "varying vec4 vFoam; varying float vWide; uniform sampler2D uFoam; uniform float uSwell;" + INHULL,
    vert: "vFoam=foam; vWide=wd; if(uSwell>0.){ vec2 wP=transformed.xz, bed=bedAt(wP); float deep=-1.45-bed.x; transformed+=heave(wP)*calmAt(wP,deep)*(1.-bed.y); transformed.y+=swash(wP,deep)*(1.-bed.y*.8); }"
  }), o = new THREE.Mesh(g, mat);
  o.frustumCulled = o.visible = false;
  o.renderOrder = 2;
  S.scene.add(o);
  S.hideInDeck.push(o);
  S.hideInWater.push(o);
  S.noPre.push(o);
  S.thin?.base.push(o);
  let trail = [], run = 0;
  return {
    o,
    step(x, z, hd, speed, dt) {
      const fx = -sin(hd), fz = -cos(hd), px = x + fx * from, pz = z + fz * from, last = trail[0], quick = abs(speed);
      for (const p of trail) p.t += dt;
      while (trail.length && trail.at(-1).t > life) trail.pop();
      if (quick > 0.35 && (!last || hypot(last.x - px, last.z - pz) > 0.32 * wide)) {
        run += last ? min(2, hypot(last.x - px, last.z - pz)) : 0;
        trail.unshift({ x: px, z: pz, nx: fz, nz: -fx, v: quick, t: 0, s: run });
        if (trail.length > ROWS - 1) trail.pop();
      }
      o.visible = G.uSwell.value > 0 && trail.length > 2;
      if (!o.visible) return;
      const list = quick > 0.35 ? [{ x: px, z: pz, nx: fz, nz: -fx, v: quick, t: 0, s: run + hypot(last?.x - px || 0, last?.z - pz || 0) }, ...trail] : trail, n = min(ROWS, list.length);
      for (let i = 0; i < n; i++) {
        const p = list[i], half = wide * (0.06 + 0.52 * min(1, p.t * p.v / 1.7)) + p.t * min(p.v, 3) * 0.27, a = min(1, p.v / 2.4) * min(1, (life - p.t) / 2.5) * (i === n - 1 ? 0 : 1);
        for (let j = 0; j < COLS; j++) {
          const u = j / (COLS - 1) * 2 - 1, k = i * COLS + j;
          v.set(p.x + p.nx * u * half, -1.45 + 0.045, p.z + p.nz * u * half).toArray(pos, k * 3);
          foam.set([u * half, p.s, a, p.t], k * 4);
          wd[k] = half;
        }
      }
      g.setDrawRange(0, (n - 1) * (COLS - 1) * 6);
      g.attributes.position.needsUpdate = g.attributes.foam.needsUpdate = g.attributes.wd.needsUpdate = true;
    },
    get size() {
      return trail.length;
    }
  };
}
