import * as THREE from "three";
import { box, lathe } from "./istana.js";
import { GB, mat4 } from "./kit.js";
const V3 = THREE.Vector3, M4 = THREE.Matrix4, { sin, cos } = Math;
const bar = (gb, a, b, w, tint) => {
  const p = new V3(...a), d = new V3(...b).sub(p), l = d.length();
  gb.add(new THREE.CylinderGeometry(w * 0.9, w, l, 7), new M4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)), { tint });
};

export const toolbox = (M, kit, r) => {
  const tone = (c, a = 0.75, b = 1.1) => {
    const k = a + r() * (b - a);
    return c.map((v) => v * k);
  };
  return {
    tray: () => {
      const g = new GB();
      lathe(g, 0, 0, 0, 1, [[0, 0], [0.28, 0], [0.32, 0.04], [0.31, 0.05], [0.27, 0.015]], [0.8, 0.46, 0.15], 18);
      for (let i = 0; i < 4; i++) lathe(g, cos(i * 1.57) * 0.15, 0.015, sin(i * 1.57) * 0.15, 1, [[0, 0], [0.04, 0], [0.085, 0.06], [0.075, 0.055], [0, 0.04]], [0.75, 0.6, 0.4], 9);
      return [g, M.brass];
    },
    basket: () => [kit.goods.basket[0].geo, kit.goods.basket[0].mat, 1.5],
    pails: () => {
      const g = new GB();
      bar(g, [0, 0, -0.85], [0, 0, 0.85], 0.022, [0.95, 0.7, 0.42]);
      for (const s of [-1, 1]) {
        for (const a of [-1, 1]) bar(g, [0, 0, s * 0.8], [a * 0.12, -0.62, s * 0.8], 0.006, [0.5, 0.4, 0.3]);
        lathe(g, 0, -0.9, s * 0.8, 1, [[0, 0], [0.11, 0], [0.145, 0.28], [0.13, 0.28], [0.12, 0.22], [0, 0.22]], [0.6, 0.42, 0.28], 12);
      }
      return [g, M.wood];
    },
    wood: () => {
      const g = new GB();
      for (let i = 0; i < 9; i++) bar(g, [i % 3 * 0.075 - 0.075, Math.floor(i / 3) * 0.07, -0.45 + r() * 0.08], [i % 3 * 0.075 - 0.075, Math.floor(i / 3) * 0.07, 0.42 + r() * 0.08], 0.036, tone([0.6, 0.45, 0.34]));
      return [g, M.wood];
    },
    broom: () => {
      const g = new GB();
      bar(g, [0, 0.1, -0.05], [0, -0.42, 0.22], 0.018, [1.2, 0.9, 0.6]);
      for (let i = 0; i < 24; i++) bar(g, [0, -0.38, 0.2], [cos(i * 2.4) * (0.03 + i * 0.004), -0.76, 0.42 + sin(i * 2.4) * (0.02 + i * 0.003)], 0.004, [1.3, 1, 0.6]);
      return [g, M.wood];
    },
    pestle: () => {
      const g = new GB();
      bar(g, [0, -0.62, 0], [0, 0.5, 0], 0.032, [0.85, 0.6, 0.4]);
      return [g, M.wood];
    },
    ladle: () => {
      const g = new GB();
      bar(g, [0, 0.06, -0.06], [0, -0.17, 0.46], 0.012, [1, 0.75, 0.5]);
      g.add(new THREE.SphereGeometry(0.05, 8, 6), mat4([0, -0.18, 0.47], 0, [1, 0.5, 1]), { tint: [0.6, 0.42, 0.28] });
      return [g, M.wood];
    },
    axe: () => {
      const g = new GB();
      bar(g, [0, 0, -0.12], [0, 0, 0.5], 0.018, [1, 0.72, 0.46]);
      box(g, 0, -0.06, 0.48, 0.03, 0.2, 0.09, [0.35, 0.36, 0.36]);
      return [g, M.wood];
    },
    knife: () => {
      const g = new GB();
      bar(g, [0, 0, -0.03], [0, 0, 0.09], 0.013, [0.6, 0.4, 0.25]);
      box(g, 0, -0.01, 0.18, 0.006, 0.045, 0.2, [0.5, 0.52, 0.52]);
      return [g, M.wood];
    },
    pail: () => {
      const g = new GB();
      bar(g, [0, 0, 0], [0, 1.2, 0], 0.008, [0.6, 0.5, 0.35]);
      lathe(g, 0, -0.28, 0, 1, [[0, 0], [0.1, 0], [0.13, 0.26], [0.12, 0.26], [0, 0.2]], [0.6, 0.42, 0.28], 10);
      return [g, M.wood];
    },
    linen: () => {
      const g = new GB();
      for (let i = 0; i < 5; i++) g.add(new THREE.SphereGeometry(0.1, 9, 6), mat4([(i - 2) * 0.09, 0, (i % 2) * 0.05], i, [1.1, 0.4, 0.9]), { tint: [0.45, 0.08, 0.05].map((c) => c * (0.8 + i % 3 * 0.2)) });
      return [g, M.cloth];
    },
    bowl: () => {
      const g = new GB();
      lathe(g, 0, 0, 0, 1, [[0, 0], [0.05, 0], [0.11, 0.08], [0.1, 0.08], [0, 0.05]], [0.7, 0.5, 0.3], 11);
      return [g, M.wood];
    }
  };
};
