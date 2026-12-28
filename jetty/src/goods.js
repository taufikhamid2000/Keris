import * as THREE from "three";
import { GB, mat4 } from "./kit.js";
import { lathe } from "./istana.js";
import { out } from "./ship.js";
const { sin, cos, PI } = Math;
export const KINDS = {
  stone: { name: "stone", mid: 0.045, r: 0.05, speed: 13, bounce: 0.28, noise: 16 },
  coconut: { name: "coconut", mid: 0.1, r: 0.1, speed: 11, bounce: 0.36, noise: 14, drink: 0.35, left: "husk" },
  husk: { name: "empty coconut", mid: 0.095, r: 0.1, speed: 11.5, bounce: 0.36, noise: 14 },
  banana: { name: "bananas", mid: 0.05, r: 0.08, speed: 11, bounce: 0.12, noise: 6, eat: 0.25, grill: 0.5 },
  mango: { name: "mango", mid: 0.045, r: 0.05, speed: 12.5, bounce: 0.2, noise: 7, eat: 0.2 },
  fish: { name: "dried fish", mid: 0.018, r: 0.05, speed: 10, bounce: 0.1, noise: 6, eat: 0.35, grill: 0.5 },
  nasi: { name: "rice parcel", mid: 0.04, r: 0.07, speed: 10.5, bounce: 0.08, noise: 6, eat: 0.6 },
  pot: { name: "small pot", mid: 0.085, r: 0.09, speed: 10, bounce: 0, noise: 22, breaks: true },
  shard: { mid: 0.012, r: 0.02, bounce: 0.3, noise: 0 },
  cup: { mid: 0.03, r: 0.05 },
  kembung: { name: "mackerel", mid: 0.03, r: 0.05, speed: 11, bounce: 0.08, noise: 5, eat: 0.06, grill: 0.42, sell: 2 },
  siakap: { name: "sea bass", mid: 0.045, r: 0.07, speed: 10, bounce: 0.06, noise: 6, eat: 0.08, grill: 0.75, sell: 3 },
  todak: { name: "needlefish", mid: 0.03, r: 0.05, speed: 12, bounce: 0.06, noise: 5, eat: 0.06, grill: 0.5, sell: 2.5 },
  pari: { name: "stingray", mid: 0.03, r: 0.09, speed: 8.5, bounce: 0.02, noise: 7, eat: 0.04, grill: 0.95, sell: 2.5 },
  durian: { name: "durian", mid: 0.12, r: 0.13, speed: 8.5, bounce: 0.12, noise: 15, eat: 0.7 },
  melaka: { name: "melaka fruit", mid: 0.018, r: 0.03, speed: 13, bounce: 0.3, noise: 4, eat: 0.12 }
};
export const PLACES = [
  ["coconut", 0.62, 2.7], ["coconut", 0.42, 2.45], ["stone", 0.9, 4.2], ["stone", 0.76, 4.34], ["stone", 0.98, 4.42],
  ["mango", -0.05, 10.05], ["pot", 0.72, 9.6], ["fish", -0.52, -8.75], ["pot", -0.92, -9.6], ["stone", 0.9, -10.4], ["stone", 0.78, -10.55],
  ["coconut", 0.86, -15.6], ["pot", 0.85, -19.4], ["stone", 0.7, -23.4], ["coconut", -0.8, -24.6],
  ["coconut", -3.1, -32], ["coconut", -4.4, -31.8], ["stone", -2.4, -33.6], ["stone", -2.2, -33.8], ["stone", -5.9, -39.1], ["stone", -6.1, -38.9],
  ["coconut", -8.7, -38.3], ["coconut", -19.1, -35.2], ["coconut", 2.5, -41.6], ["coconut", -9.6, -47.9], ["coconut", -1.6, -50.6],
  ["fish", -13.9, -30.5, 2], ["fish", -14.5, -30.55, 2], ["fish", -15.2, -30.8, 2], ["fish", -20.1, -24.1], ["pot", -21.5, -23.3],
  ["pot", -3.6, -54.9, 2], ["mango", -3.45, -54.45, 2], ["pot", -5.6, -52.4], ["stone", -8.6, -50.3], ["stone", -8.4, -50.5], ["mango", -14, -41.4, 3], ["pot", -15.7, -40.9, 3],
  ["stone", -9.4, -57.6], ["stone", -11.7, -64], ["stone", -9.6, -70, 9], ["stone", -12.2, -84, 9], ["stone", -9.2, -98, 9], ["coconut", -14, -104, 9],
  ["melaka", -16.9, -49.3, 3], ["melaka", -15.3, -49, 3], ["melaka", -16.7, -47.1, 3],
  ["durian", -13.4, -66.6, 9], ["durian", -14.1, -67.3, 9], ["durian", -7.2, -73.8, 9],
  ["coconut", -28.8, -180.4, 9], ["coconut", 1.5, -178.2, 9], ["coconut", -43.9, -180.8, 9], ["mango", -26.4, -166.4, 8], ["pot", -16.4, -166.3, 8], ["pot", -13.6, -163.2, 8], ["stone", -31.2, -160.9, 8], ["stone", -31, -161.2, 8], ["mango", -36.9, -173.4, 8], ["nasi", -20.6, -167.6, 8],
  ...[["coconut", 4.6, -3.45, 4], ["mango", 2.35, -3.3, 4], ["fish", 8.7, -2.6, 4], ["pot", 5.2, 3.55, 4], ["stone", 0.9, 2.2, 4]].map(([k, u, v, h]) => {
    const [x, , z] = out(u, v);
    return [k, x, z, h];
  })
];
export const WARES = [
  ["banana", "som", -8.22, -36.15, 1, 0.38], ["banana", "som", -7.15, -36.23, 1, 0.38], ["mango", "som", -7.78, -35.8, 1, 0.36], ["mango", "som", -7.66, -35.7, 1, 0.36], ["nasi", "som", -7.62, -35.86, 3, 0.36], ["coconut", "som", -7.3, -35.62, 2, 0],
  ["fish", "dara", 0.9, 2.12, 3, 0.3], ["fish", "dara", 1, 2.24, 3, 0.31]
];
export const BASKETS = [["som", -7.7, -35.77, 1.9], ["dara", 0.95, 2.18, 1.5]];
export const JARS = [[-0.98, -21.5, 0.58, 0], [-11.4, -47.5, 0.68], [-2.65, -52.9, 0.7], [-9.2, -44.05, 0.68], [-26.3, -167.3, 0.8, 8], [-12, -164, 0.72, 8]];

export function shapes() {
  const make = (f) => {
    const gb = new GB();
    f(gb);
    return gb.build();
  };
  const ball = (gb, r, s, tint, at = [0, 0, 0], n = 12) => gb.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), mat4(at, 0, s), { tint });
  const nut = (gb, cut) => {
    const g = new THREE.SphereGeometry(0.1, 16, 12), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.05 * cos(Math.atan2(z, x) * 3) * (1 - Math.abs(y) * 8);
      P.setXYZ(i, x * k, cut && y > 0.072 ? 0.078 : y * 1.12, z * k);
    }
    g.computeVertexNormals();
    gb.add(g, mat4([0, 0.105, 0]), { tint: [0.1, 0.13, 0.035] });
    if (cut) {
      gb.add(new THREE.CircleGeometry(0.066, 14), mat4([0, 0.186, 0], 0, 1, -PI / 2), { tint: [0.75, 0.7, 0.56] });
      gb.add(new THREE.CircleGeometry(0.03, 12), mat4([0, 0.188, 0], 0, 1, -PI / 2), { tint: [0.04, 0.03, 0.02] });
    } else gb.add(new THREE.ConeGeometry(0.03, 0.025, 7), mat4([0, 0.22, 0]), { tint: [0.24, 0.16, 0.08] });
  };
  const swimmer = (gb, long, tall, wide, back, belly, beak = 0) => {
    const g = new THREE.SphereGeometry(1, 14, 18).rotateX(PI / 2), P = g.attributes.position, o = gb.p.length;
    for (let i = 0; i < P.count; i++) {
      const z = P.getZ(i), k = z > 0 ? 1 - 0.28 * z * z : 1 - 0.55 * z * z;
      P.setXYZ(i, P.getX(i) * wide * k, P.getY(i) * tall * k, z * long);
    }
    g.computeVertexNormals();
    gb.add(g, mat4([0, wide + 0.004, 0], 0, 1, 0, PI / 2 - 0.12), { tint: back });
    for (let i = o; i < gb.p.length; i += 3) {
      const low = Math.min(1, Math.max(0, (gb.p[i] + tall * 0.25) / tall)), eye = Math.hypot(gb.p[i + 2] - long * 0.74, gb.p[i] + tall * 0.12) < long * 0.045;
      for (let k = 0; k < 3; k++) gb.c[i + k] = eye ? 0.02 : back[k] + (belly[k] - back[k]) * low;
    }
    const fin = (pts, tint) => {
      const f = new THREE.BufferGeometry();
      f.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
      f.setAttribute("uv", new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 0]), 2));
      f.setIndex(Array.from({ length: pts.length - 2 }, (_, k) => [0, k + 1, k + 2]).flat());
      f.computeVertexNormals();
      gb.add(f, mat4([0, 0, 0]), { tint });
    };
    const y = wide + 0.004, dark = back.map((c) => c * 0.75);
    fin([[0, y, -long * 0.86], [-tall * 1.15, y + 0.006, -long * 1.24], [-tall * 0.25, y, -long * 1.08], [tall * 1.05, y + 0.004, -long * 1.24]], dark);
    fin([[-tall * 0.8, y, long * 0.25], [-tall * 1.5, y, -long * 0.02], [-tall * 0.72, y, -long * 0.42]], dark);
    fin([[tall * 0.8, y, -long * 0.05], [tall * 1.35, y, -long * 0.3], [tall * 0.6, y, -long * 0.5]], dark);
    fin([[0, y + wide * 0.9, long * 0.36], [tall * 0.35, y + wide * 1.1, long * 0.08], [tall * 0.62, y + wide * 0.8, long * 0.16]], dark);
    if (beak) gb.add(new THREE.ConeGeometry(tall * 0.3, beak, 6), mat4([0, y, long + beak * 0.4], 0, 1, PI / 2), { tint: dark });
  };
  return {
    stone: make((gb) => {
      const g = new THREE.IcosahedronGeometry(0.052, 1), P = g.attributes.position, seen = new Map();
      for (let i = 0; i < P.count; i++) {
        const v = [P.getX(i), P.getY(i), P.getZ(i)], id = v.map((n) => n.toFixed(3)).join();
        if (!seen.has(id)) seen.set(id, 0.84 + 0.3 * Math.abs(sin(seen.size * 7.7)));
        const k = seen.get(id);
        P.setXYZ(i, v[0] * k * 1.2, v[1] * k * 0.85, v[2] * k);
      }
      g.computeVertexNormals();
      gb.add(g, mat4([0, 0.045, 0]), { tint: [0.13, 0.125, 0.115], tris: Array.from({ length: P.count }, (_, k) => k) });
    }),
    coconut: make((gb) => nut(gb, false)),
    husk: make((gb) => nut(gb, true)),
    banana: make((gb) => {
      for (let i = 0; i < 6; i++) gb.add(new THREE.TorusGeometry(0.11, 0.019, 6, 8, 1.5), mat4([(i % 3 - 1) * 0.036, 0.02 + (i > 2) * 0.03 - 0.08, (i > 2) * 0.01], PI / 2 + (i % 3 - 1) * 0.16, 1, 0, 0.82), { tint: i % 2 ? [0.5, 0.33, 0.04] : [0.42, 0.3, 0.045] });
      gb.add(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 6), mat4([0, 0.05, -0.075], 0, 1, -0.9), { tint: [0.2, 0.17, 0.05] });
    }),
    mango: make((gb) => ball(gb, 0.05, [0.92, 0.9, 1.25], [0.72, 0.34, 0.05], [0, 0.045, 0])),
    fish: make((gb) => {
      const tint = [0.42, 0.33, 0.22];
      ball(gb, 1, [0.045, 0.016, 0.14], tint, [0, 0.018, 0], 10);
      gb.add(new THREE.ConeGeometry(0.05, 0.075, 4), mat4([0, 0.018, -0.16], 0, [1, 1, 0.16], PI / 2), { tint: [0.34, 0.25, 0.15] });
      ball(gb, 0.007, 1, [0.03, 0.02, 0.02], [0.02, 0.03, 0.1], 6);
    }),
    kembung: make((gb) => swimmer(gb, 0.17, 0.05, 0.026, [0.08, 0.15, 0.19], [0.42, 0.44, 0.43])),
    siakap: make((gb) => swimmer(gb, 0.24, 0.085, 0.042, [0.13, 0.135, 0.1], [0.42, 0.39, 0.29])),
    todak: make((gb) => swimmer(gb, 0.34, 0.036, 0.024, [0.05, 0.14, 0.16], [0.42, 0.45, 0.45], 0.2)),
    pari: make((gb) => {
      const g = new THREE.SphereGeometry(1, 20, 10), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z), wing = 0.17 + 0.075 * Math.abs(sin(a)) ** 1.5 - 0.02 * cos(a * 2);
        P.setXYZ(i, sin(a) * r * wing * 1.12, 0.03 + y * 0.03 * (1.1 - r * 0.85) + 0.012 * r * r, cos(a) * r * wing);
      }
      g.computeVertexNormals();
      const N = g.attributes.normal, o = gb.p.length;
      gb.add(g, mat4([0, 0, 0]), { tint: [0.27, 0.21, 0.15] });
      for (let i = o; i < gb.p.length; i += 3) if (gb.n[i + 1] < -0.1) gb.c[i] = 0.5, gb.c[i + 1] = 0.47, gb.c[i + 2] = 0.41;
      gb.add(new THREE.ConeGeometry(0.012, 0.42, 5), mat4([0, 0.035, -0.36], 0, 1, -PI / 2), { tint: [0.2, 0.16, 0.12] });
      for (const s of [-1, 1]) ball(gb, 0.011, 1, [0.03, 0.025, 0.02], [s * 0.035, 0.062, 0.1], 7);
    }),
    durian: make((gb) => {
      ball(gb, 0.105, [1, 1.12, 1], [0.24, 0.23, 0.07], [0, 0.12, 0], 14);
      for (let i = 0; i < 150; i++) {
        const y = 1 - 2 * (i + 0.5) / 150, a = i * 2.39996, r = Math.sqrt(1 - y * y), n = new THREE.Vector3(r * cos(a), y * 1.12, r * sin(a)), g = new THREE.ConeGeometry(0.0125, 0.03, 4), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize());
        gb.add(g, new THREE.Matrix4().compose(n.multiplyScalar(0.112).add(new THREE.Vector3(0, 0.12, 0)), q, new THREE.Vector3(1, 1, 1)), { tint: i % 3 ? [0.3, 0.29, 0.085] : [0.2, 0.21, 0.06] });
      }
      gb.add(new THREE.CylinderGeometry(0.011, 0.014, 0.07, 6), mat4([0, 0.265, 0]), { tint: [0.2, 0.14, 0.07] });
    }),
    melaka: make((gb) => {
      for (const [x, z] of [[0, 0], [0.034, 0.012], [0.012, 0.036]]) ball(gb, 0.018, [1.05, 0.95, 1.05], [0.42, 0.5, 0.14], [x, 0.018, z], 9);
    }),
    nasi: make((gb) => {
      gb.add(new THREE.CylinderGeometry(0.045, 0.085, 0.085, 4), mat4([0, 0.0425, 0], PI / 4, [1.15, 1, 0.8]), { tint: [0.13, 0.22, 0.05] });
      for (const a of [0, PI / 2]) gb.add(new THREE.BoxGeometry(0.012, 0.006, a ? 0.11 : 0.13), mat4([0, 0.088, 0], a), { tint: [0.6, 0.5, 0.3] });
      gb.add(new THREE.TorusGeometry(0.014, 0.004, 4, 8), mat4([0, 0.1, 0]), { tint: [0.6, 0.5, 0.3] });
    }),
    pot: make((gb) => lathe(gb, 0, 0, 0, 1, [[0, 0], [0.045, 0], [0.085, 0.045], [0.09, 0.085], [0.062, 0.125], [0.05, 0.14], [0.064, 0.165], [0.056, 0.165], [0.042, 0.14], [0.05, 0.12]], [0.4, 0.17, 0.08], 16)),
    shard: make((gb) => gb.add(new THREE.CylinderGeometry(0.09, 0.08, 0.055, 3, 1, true, 0, 0.75), mat4([0, 0.02, -0.075]), { tint: [0.4, 0.17, 0.08] })),
    cup: make((gb) => lathe(gb, 0, 0, 0, 1, [[0, 0], [0.035, 0.005], [0.056, 0.03], [0.06, 0.055], [0.054, 0.055], [0.045, 0.03], [0, 0.02]], [0.17, 0.09, 0.045], 14))
  };
}
