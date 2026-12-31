import * as THREE from "three";
import { nets } from "../sculpt/field.mjs";
import { pieces, tailor } from "./dye.js";
import { loadHero } from "./hero.js";
import { patch } from "./shading.js";
import { mix, ss } from "./sums.js";
const { abs, hypot, max, min, sin, sqrt } = Math, V3 = THREE.Vector3;
const SHIRT = { dye: [70, 88, 98], motif: "check", thread: [112, 130, 138] };

const round = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const limb = (a, b, ra, rb) => {
  const v = new V3().subVectors(b, a), l = v.lengthSq();
  return (x, y, z) => {
    const px = x - a.x, py = y - a.y, pz = z - a.z, t = min(1, max(0, (px * v.x + py * v.y + pz * v.z) / l));
    return hypot(px - v.x * t, py - v.y * t, pz - v.z * t) - mix(ra, rb, t);
  };
};
const egg = (c, r) => (x, y, z) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = sqrt(a * a + b * b + d * d);
  return k < 1e-6 ? -min(...r) : k * (k - 1) / hypot(a / r[0], b / r[1], d / r[2]);
};
const noise = (x, y, z) => sin(x * 41 + sin(z * 29)) * sin(y * 37 + sin(x * 31)) * sin(z * 43 + sin(y * 23));

function solid(f, lo, hi, step, tint) {
  const { pos, idx } = nets(f, lo, hi, step), g = new THREE.BufferGeometry(), n = [], c = [], e = 0.004;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], d = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...d) || 1;
    n.push(d[0] / l, d[1] / l, d[2] / l);
    c.push(...tint(x, y, z));
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  return g;
}
const cloth = (rough) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide }), "plain", { shade: 0.3 });

export async function loadTaufik(renderer) {
  const man = await loadHero(renderer), skin = man.meshes.find((m) => m.name.startsWith("skin")), { skeleton } = skin, back = skin.bindMatrix.clone().invert();
  const joint = (n) => new V3().applyMatrix4(skeleton.boneInverses[skeleton.bones.indexOf(man.bone[n])].clone().invert()).applyMatrix4(back);
  const shirt = new Set(), wear = man.meshes.find((m) => /^clothes/.test(m.name));
  wear.geometry = wear.geometry.clone();
  for (const p of pieces([wear]).shirt) for (const i of p.vertices) shirt.add(i);
  const I = wear.geometry.index, P = wear.geometry.attributes.position, keep = [];
  for (let i = 0; i < I.count; i += 3) if (shirt.has(I.getX(i))) keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
  wear.geometry.setIndex(keep);
  const hip = joint("pelvis");
  for (const i of shirt) {
    const y = P.getY(i), t = min(1, max(0, (1.07 - y) / 0.11)), out = 1 + 0.07 * t;
    if (abs(P.getX(i) - hip.x) < 0.26) P.setXYZ(i, hip.x + (P.getX(i) - hip.x) * out, y - 0.085 * t, hip.z + (P.getZ(i) - hip.z) * out);
  }
  for (const m of man.meshes) if (/^(gear|keris)/.test(m.name)) m.visible = false;
  man.meshes = man.meshes.filter((m) => !/^(gear|keris)/.test(m.name));

  const legs = ["l", "r"].map((s) => ({ s, a: joint("thigh_" + s), b: joint("calf_" + s), c: joint("foot_" + s) }));
  const seat = egg([hip.x, 0.95, hip.z + 0.005], [0.172, 0.14, 0.122]);
  const parts = legs.map((o) => [limb(o.a, o.b, 0.098, 0.071), limb(o.b, new V3().lerpVectors(o.b, o.c, 0.94), 0.069, 0.062)]);
  const jeans = (x, y, z) => {
    const leg = parts.map(([p, q]) => round(p(x, y, z), q(x, y, z), 0.05)), low = max(0, 0.3 - y), fold = 0.0035 * sin(y * 95 + x * 20) * ss(0.34, 0.1, y) + 0.002 * noise(x, y, z);
    return max(round(seat(x, y, z), min(leg[0], leg[1]), 0.05), y - 1.03) - low * 0.012 + fold;
  };
  const denim = solid(jeans, [hip.x - 0.32, 0.02, hip.z - 0.26], [hip.x + 0.32, 1.06, hip.z + 0.3], 0.0135, (x, y, z) => {
    const worn = 0.55 * ss(0.95, 0.75, y) * ss(0.35, 0.6, y) * ss(hip.z, hip.z + 0.1, z), k = 0.82 + 0.5 * worn + 0.12 * noise(x * 3, y * 3, z * 3);
    return [0.032 * k + 0.02 * worn, 0.046 * k + 0.022 * worn, 0.078 * k + 0.022 * worn];
  });
  {
    const Q = denim.attributes.position, at = [], how = [], id = (n) => skeleton.bones.indexOf(man.bone[n]);
    for (let i = 0; i < Q.count; i++) {
      const [x, y, z] = [Q.getX(i), Q.getY(i), Q.getZ(i)], near = parts.map(([p, q]) => min(p(x, y, z), q(x, y, z))), o = legs[+(near[1] < near[0])];
      const top = ss(o.a.y - 0.13, o.a.y + 0.05, y), knee = ss(o.b.y + 0.06, o.b.y - 0.06, y) * (1 - top);
      at.push(id("pelvis"), id("thigh_" + o.s), id("calf_" + o.s), 0);
      how.push(top, 1 - top - knee, knee, 0);
    }
    denim.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(at, 4));
    denim.setAttribute("skinWeight", new THREE.Float32BufferAttribute(how, 4));
  }
  const trousers = new THREE.SkinnedMesh(denim, cloth(0.92));
  trousers.name = "jeans";
  trousers.bind(skeleton, skin.bindMatrix);
  trousers.frustumCulled = false;
  skin.parent.add(trousers);
  man.meshes.push(trousers);

  const pinned = (g, m, bone) => {
    g.applyMatrix4(skin.bindMatrix).applyMatrix4(skeleton.boneInverses[skeleton.bones.indexOf(bone)]);
    const o = new THREE.Mesh(g, m);
    bone.add(o);
    return o;
  };
  const S = skin.geometry.attributes.position;
  let crown = -9, nose = -9;
  for (let i = 0; i < S.count; i++) crown = max(crown, S.getY(i)), S.getY(i) > 1.4 && (nose = max(nose, S.getZ(i)));
  const mid = nose - 0.103, skull = egg([0, crown - 0.071, mid], [0.082, 0.098, 0.103]);
  const hair = (x, y, z) => {
    const f = z - mid, line = crown - 0.036 - 0.075 * ss(0.05, -0.03, f) - 0.03 * ss(0.062, 0.08, abs(x)) * ss(0.075, 0.03, f);
    return max(skull(x, y, z) - 0.004 - 0.012 * ss(crown - 0.07, crown, y) + 0.0016 * noise(x * 7, y * 3, z * 7), (line + 0.006 * noise(x * 5, 0.3, z * 5) - y) * 0.8);
  };
  pinned(solid(hair, [-0.12, crown - 0.18, mid - 0.14], [0.12, crown + 0.07, mid + 0.14], 0.0055, (x, y, z) => {
    const k = 1 + 0.35 * noise(x * 11, y * 3, z * 11);
    return [0.0065 * k, 0.0055 * k, 0.005 * k];
  }), cloth(0.88), man.bone.head);
  const slippers = legs.map((o) => {
    const ball = joint("ball_" + o.s), way = new V3(ball.x - o.c.x, 0, ball.z - o.c.z).normalize(), cx = o.c.x + way.x * 0.065, cz = o.c.z + way.z * 0.065;
    const sole = (x, y, z) => {
      const a = (x - cx) * way.x + (z - cz) * way.z, b = (x - cx) * way.z - (z - cz) * way.x, wide = 0.043 + 0.008 * ss(-0.05, 0.08, a);
      return max(hypot(max(0, abs(a) - 0.09), b) - wide, abs(y + 0.004) - 0.011);
    };
    return pinned(solid(sole, [cx - 0.17, -0.03, cz - 0.17], [cx + 0.17, 0.03, cz + 0.17], 0.007, () => [0.03, 0.05, 0.13]), cloth(0.8), man.bone["foot_" + o.s]);
  });
  const bare = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  bare.needsUpdate = true;
  man.mats.cloth.aoMap = bare;
  const { dress, parts: panels } = tailor(man);
  let done = false;
  const again = () => {
    if (done) return;
    dress({ shirt: SHIRT });
    const { map } = man.mats.cloth, c = map?.image, g = c?.getContext?.("2d");
    if (!g) return;
    done = true;
    for (const b of panels.shirt) {
      const x = max(0, Math.floor(b.u0 * c.width)), y = max(0, Math.floor(b.v0 * c.height)), w = Math.ceil((b.u1 - b.u0) * c.width) + 2, h = Math.ceil((b.v1 - b.v0) * c.height) + 2, d = g.getImageData(x, y, w, h), q = d.data;
      for (let i = 0; i < q.length; i += 4) {
        const k = max(q[i], q[i + 1], q[i + 2]) / 62;
        if (k < 1) for (let j = 0; j < 3; j++) q[i + j] = SHIRT.dye[j] * (0.6 + 0.4 * k);
      }
      g.putImageData(d, x, y);
    }
    map.needsUpdate = true;
  };
  return Object.assign(man, { shoes: (on) => slippers.forEach((o) => o.visible = on), again });
}
