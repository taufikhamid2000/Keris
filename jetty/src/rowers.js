import * as THREE from "three";
import { file, pause } from "./load.js";
import { loadHero } from "./hero.js";
import { coarse } from "./lean.js";
import { puppet } from "./tackle.js";
const { cos, floor, max, PI, sin } = Math, V3 = THREE.Vector3, FRAMES = 8, MOST = 64;
const SIT = { hip: [0.36, 0, 0], turn: 0, twist: 0, tilt: 0, look: 0, l: [0.15, 0.09, 0.56, -8, 6], r: [-0.15, 0.09, 0.56, -8, -6] };
const GRIP = { Lh: [-0.3, -0.25, 1, -0.1, -1, 0, 0.92], Rh: [0.3, -0.25, 1, 0.1, -1, 0, 0.92], Le: [0.7, -0.5, -0.4], Re: [-0.7, -0.5, -0.4] };
const FRAME = {
  row: (t) => {
    const c = cos(t * 2 * PI), s = sin(t * 2 * PI), y = 0.77 + 0.09 * s, z = 0.42 + 0.2 * c;
    return { ...SIT, lean: 3 + 15 * c, bend: 5 + 4 * c, head: -8 * c, ...GRIP, L: [0.13, y, z], R: [-0.13, y, z] };
  },
  rest: (t) => ({ ...SIT, lean: 9 + 2 * t, bend: 12 + 2 * t, head: 4 - 8 * t, L: [0.2, 0.56, 0.36], R: [-0.2, 0.56, 0.36], Lh: [0, -0.4, 1, 0, -1, 0, 0.25], Rh: [0, -0.4, 1, 0, -1, 0, 0.25], Le: [0.8, -0.2, -0.3], Re: [-0.8, -0.2, -0.3] }),
  stand: (t) => ({ hip: [0.87, 0, 0.012 * (t * 2 - 1)], turn: 0, twist: 4 - 8 * t, tilt: 0, look: 1, lean: 2, bend: 3 + t, head: 2, l: [0.13, 0.07, 0.05, 0, 8], r: [-0.14, 0.07, -0.05, 0, -14], L: [0.24, 0.86, 0.12], R: [-0.24, 0.86, 0.12] }),
  cheer: (t) => ({ hip: [0.84 + 0.03 * t, 0, 0], turn: 0, twist: 0, tilt: 0, look: 1, lean: -3, bend: 0, head: -8, l: [0.15, 0.07, 0.08, 0, 8], r: [-0.15, 0.07, -0.08, 0, -14], L: [0.26, 1.62 + 0.14 * t, 0.12], R: [-0.24, 1.7 - 0.12 * t, 0.16], Lh: [0, 1, 0, 0, 0, 1, 0.8], Rh: [0, 1, 0, 0, 0, 1, 0.8] })
};

function blending(from, mixing) {
  const m = Object.assign(from.clone(), { onBeforeCompile: from.onBeforeCompile }), f = m.onBeforeCompile, k = from.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    f(s, r);
    s.uniforms.uMix = mixing;
    s.vertexShader = s.vertexShader.replace("void main() {", "attribute vec3 next, nextN; uniform float uMix;\nvoid main() {").replace("#include <beginnormal_vertex>", "vec3 objectNormal=normalize(mix(normal,nextN,uMix));").replace("#include <begin_vertex>", "vec3 transformed=mix(position,next,uMix);");
  };
  m.customProgramCacheKey = () => k.call(from) + "blend";
  return m;
}

export function skins(o, ids, M = new THREE.Matrix4()) {
  const { position: P, normal: N, skinIndex: J, skinWeight: W } = o.geometry.attributes, B = o.skeleton.boneMatrices, n = ids.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), e = new Float32Array(12), v = new V3();
  ids.forEach((id, i) => {
    e.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = W.getComponent(id, k), b = J.getComponent(id, k) * 16;
      if (w) for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) e[c * 3 + r] += B[b + c * 4 + r] * w;
    }
    const x = P.getX(id), y = P.getY(id), z = P.getZ(id), a = N.getX(id), b = N.getY(id), c = N.getZ(id);
    v.set(e[0] * x + e[3] * y + e[6] * z + e[9], e[1] * x + e[4] * y + e[7] * z + e[10], e[2] * x + e[5] * y + e[8] * z + e[11]).applyMatrix4(M).toArray(pos, i * 3);
    v.set(e[0] * a + e[3] * b + e[6] * c, e[1] * a + e[4] * b + e[7] * c, e[2] * a + e[5] * b + e[8] * c).normalize().toArray(nor, i * 3);
  });
  return [pos, nor];
}

async function bake(renderer, who, cell) {
  const [m, pose] = await Promise.all([loadHero(renderer, { dir: `people/${who}/` }), file(`people/${who}/pose.json`).then((b) => JSON.parse(new TextDecoder().decode(b)))]), self = puppet(m, pose.bones), frames = {};
  m.group.position.set(0, 0, 0);
  m.group.rotation.set(0, 0, 0);
  const looks = [["cloth", /^(clothes|gear)/], ["skin", /^skin/]].map(([mat, like]) => {
    const list = m.meshes.filter((o) => like.test(o.name)).map((o) => {
      const I = coarse(o.geometry, cell).index.array, ids = [...new Set(I)], to = new Map(ids.map((id, i) => [id, i]));
      return { o, ids, index: Array.from(I, (i) => to.get(i)) };
    });
    let base = 0;
    const index = [], uv = [], color = [];
    for (const { o, ids, index: I } of list) {
      const { uv: U, color: C } = o.geometry.attributes;
      for (const i of I) index.push(i + base);
      for (const id of ids) uv.push(U.getX(id), U.getY(id)), color.push(C ? C.getX(id) : 1, C ? C.getY(id) : 1, C ? C.getZ(id) : 1);
      base += ids.length;
    }
    return { mat: m.mats[mat], list, n: base, index: new THREE.BufferAttribute(new Uint16Array(index), 1), uv: new THREE.Float32BufferAttribute(uv, 2), color: new THREE.Float32BufferAttribute(color, 3) };
  });
  for (const [name, f] of Object.entries(FRAME)) {
    const count = name === "row" ? FRAMES : 2;
    frames[name] = [];
    for (let i = 0; i < count; i++) {
      self.release();
      self.lay(f(name === "row" ? i / FRAMES : i), 1);
      m.group.updateMatrixWorld(true);
      frames[name].push(looks.map((q) => {
        const pos = new Float32Array(q.n * 3), nor = new Float32Array(q.n * 3);
        let at = 0;
        for (const { o, ids } of q.list) {
          o.skeleton.update();
          const [a, b] = skins(o, ids);
          pos.set(a, at);
          nor.set(b, at);
          at += a.length;
        }
        return [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(nor, 3)];
      }));
      await pause();
    }
  }
  self.release();
  m.group.visible = false;
  return { looks, frames };
}

export async function crewPool(renderer, bodies = ["beras", "awang"], cell = 0.034) {
  const group = new THREE.Group(), pools = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new V3(0, 1, 0), p = new V3(), one = new V3(1, 1, 1), color = new THREE.Color();
  for (const who of bodies) {
    const { looks, frames } = await bake(renderer, who, cell);
    for (const [name, list] of Object.entries(frames)) {
      const mixing = { value: 0 };
      pools.push({ who, name, list, mixing, n: 0, meshes: looks.map((k) => {
        const g = new THREE.BufferGeometry();
        g.setIndex(k.index);
        g.setAttribute("uv", k.uv);
        g.setAttribute("color", k.color);
        const o = new THREE.InstancedMesh(g, blending(k.mat, mixing), MOST);
        o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        o.setColorAt(0, color.setRGB(1, 1, 1));
        Object.assign(o, { count: 0, visible: false, frustumCulled: false, castShadow: true, receiveShadow: true });
        group.add(o);
        return o;
      }) });
      const last = pools.at(-1);
      last.meshes.forEach((o, i) => {
        const [a, b] = list[0][i];
        o.geometry.setAttribute("position", a);
        o.geometry.setAttribute("normal", b);
        o.geometry.setAttribute("next", list[1][i][0]);
        o.geometry.setAttribute("nextN", list[1][i][1]);
        o.userData.fine = o.geometry.index;
        o.userData.few = coarse(o.geometry, 0.062, 1).index;
      });
    }
  }
  return {
    group, pools, get tris() {
      return pools.map((k) => k.meshes.reduce((a, o) => a + o.geometry.index.count / 3, 0));
    },
    detail(near) {
      for (const { meshes } of pools) for (const o of meshes) o.geometry.setIndex(near ? o.userData.fine : o.userData.few);
    },
    begin() {
      for (const k of pools) k.n = 0;
    },
    add(body, name, matrix, [x, y, z], yaw, cloth = [1, 1, 1], tone = [1, 1, 1], size = 1) {
      const k = pools.find((o) => o.who === bodies[body % bodies.length] && o.name === name);
      if (!k || k.n >= MOST) return;
      m4.compose(p.set(x, y, z), q.setFromAxisAngle(UP, yaw), one.setScalar(size)).premultiply(matrix);
      k.meshes.forEach((o, i) => {
        o.setMatrixAt(k.n, m4);
        o.setColorAt(k.n, color.setRGB(...i ? tone : cloth));
      });
      k.n++;
    },
    end(phase, clock) {
      for (const k of pools) {
        const on = k.n > 0, n = k.list.length, t = k.name === "row" ? ((phase % 1) + 1) % 1 * n : 0.5 + 0.5 * sin(clock * (k.name === "cheer" ? 7 : 1.1)), a = k.name === "row" ? floor(t) % n : 0, b = k.name === "row" ? (a + 1) % n : 1;
        k.mixing.value = k.name === "row" ? t - floor(t) : max(0, t);
        k.meshes.forEach((o, i) => {
          o.visible = on;
          o.count = k.n;
          if (!on) return;
          o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
          if (k.name !== "row") return;
          const g = o.geometry, [p0, n0] = k.list[a][i], [p1, n1] = k.list[b][i];
          g.setAttribute("position", p0);
          g.setAttribute("normal", n0);
          g.setAttribute("next", p1);
          g.setAttribute("nextN", n1);
        });
      }
    }
  };
}
