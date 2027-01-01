import * as THREE from "three";
import { LANE, LOW } from "./denah.js";
import { mat4 } from "./kit.js";
import { banana, pandan, shrub } from "./plants.js";
import { dusun, nyiur } from "./trees.js";
const { sin, cos, PI, round } = Math;
const COLD = [0.72, 0.86, 1], WARM = [1, 0.66, 0.34];
export const POSTS = [-35, -14, 22, 38];
export const GLOWS = [...POSTS.map((x) => ({ at: [x, 4.5, 18.7], c: COLD, power: 105 })), { at: [33, 1.25, 23.5], c: [1, 0.86, 0.62], power: 17 }, { at: [-33, 1.95, 25.5], c: WARM, power: 13 }, { at: [33, 2.1, 12.4], c: [0.86, 1, 0.84], power: 12 }];
export const PEOPLE = [
  { who: "melur", name: "Mak Cik Ros", at: [33, 24.35], face: PI, cloth: [0.95, 0.5, 0.55], skin: [0.96, 0.88, 0.82], lines: ["You’re the grandson. You have his ears. Eat, don’t pay.", "Your Tok bought two banana fritters every night. One for him, one for whoever sat down.", "I was seven when I started frying here with my mother. The towers were not even a hole yet.", "They offered my brother two million for the house. He asked them where the frogs would go."] },
  { who: "suri", name: "Nek Yam", at: [-33, 25.3], face: PI, up: 1.1, near: 4.6, cloth: [0.5, 0.62, 0.8], skin: [0.9, 0.82, 0.76], lines: ["Come closer, my eyes are old. Ah. Osman’s blood. I can see it.", "Your great-great-grandfather and mine cleared this lane with one parang between them.", "Your Tok talked to that keris, you know. I thought he was lonely. Then one night I heard it answer.", "When you hold it, don’t ask it questions. Listen first."] }
];
export const SIGHTS = [
  { room: "yard", at: [30.6, 0.2, 23.3], near: 2.6, label: "Look at the menu", say: "Banana fritters, sweet potato, tea. The prices have been painted over four times." },
  { room: "yard", at: [33, 0.6, 12.2], near: 4.2, label: "Look at the surau", say: "Tok walked here for every dawn prayer. In the rain too, with a plastic bag on his songkok." },
  { room: "yard", at: [-30, -0.9, 9], near: 4.5, label: "Look at the court", say: "We played badminton here every school holiday. The line was wherever Tok said it was." },
  { room: "yard", at: [-42.2, 0.3, 19.6], near: 3.8, label: "Look at the road works", say: "The road is dug up past here. It has been dug up since I was in Form Three." },
  { room: "yard", at: [46.2, 0.3, 19.6], near: 3.8, label: "Look at the gate", say: "The rest of the lane is closed tonight. I can hear the food street from here." },
  { room: "yard", at: [-36.5, 0.7, 26], near: 5, label: "Look at the blue house", say: "The oldest house on the lane. Every beam is pegged. Not one nail." }
];

export function buildLane({ box, pipe, lathe, slope, house, fence, flat, pane, light, green, wire, add, paint, r, lit }) {
  const WALL = [0.66, 0.66, 0.58], TEAL = [0.1, 0.3, 0.26], STEEL = [0.4, 0.42, 0.44], STONE = [0.36, 0.35, 0.33];
  const boards = [], sign = (w, h, at, ry, draw) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: paint(round(w * 220), round(h * 220), draw), fog: false }));
    o.position.set(...at);
    o.rotation.y = ry;
    o.material.color.setScalar(0.75);
    boards.push(o);
  };
  for (const x of POSTS) {
    if (x !== -14 && x !== 22) pipe([x, LOW + 3.5, 17.7], 0.1, 0.07, 7, [0.36, 0.35, 0.33], { n: 8 });
    pipe([x, 4.68, 18.2], 0.03, 0.03, 1.1, [0.3, 0.3, 0.3], { rx: PI / 2 });
    box("plain", [x - 0.11, 4.55, 18.4], [x + 0.11, 4.64, 18.95], [0.3, 0.3, 0.32]);
    lit.add(new THREE.PlaneGeometry(0.18, 0.46), mat4([x, 4.54, 18.7], 0, 1, PI / 2), { tint: [7, 8, 9] });
  }
  for (const y of [5.3, 5.55]) wire([-35, y, 17.7], [-14, y, 17.7], 0.7), wire([22, y, 17.7], [38, y, 17.7], 0.6);
  for (const [a, b] of [[-42, -0.4], [1.9, 46]]) box("plain", [a, LOW - 0.1, 17.24], [b, LOW + 0.015, 17.44], STONE);
  box("plain", [-42, LOW - 0.1, 21.76], [46, LOW + 0.015, 22], STONE);

  house({ at: [-33, 28.7], turn: PI, w: 8.4, d: 6, wall: [0.14, 0.34, 0.56], roof: [0.34, 0.16, 0.12], trim: [0.72, 0.7, 0.62], panes: [WARM, null, WARM], door: [0.95, 0.72, 0.42], bulb: 1 });
  house({ at: [43.4, 27.4], turn: PI, wall: [0.5, 0.42, 0.24], roof: [0.13, 0.24, 0.19], panes: [WARM, null, [0.012, 0.014, 0.02]] });
  house({ at: [43, 9], turn: 0, wall: [0.44, 0.3, 0.26], roof: [0.3, 0.32, 0.33], panes: [[0.5, 0.72, 0.85], null, WARM], block: true, f: 0.4 });
  house({ at: [25.4, 4], turn: 0, w: 7, wall: [0.34, 0.45, 0.36], roof: [0.36, 0.13, 0.09], panes: [WARM, null, WARM] });
  house({ at: [-41.5, 6], turn: PI / 2, wall: [0.6, 0.5, 0.34], roof: [0.14, 0.22, 0.32], panes: [WARM, null, [0.012, 0.014, 0.02]] });
  house({ at: [-25.5, -4.5], turn: 0, w: 9, wall: [0.5, 0.36, 0.4], roof: [0.3, 0.32, 0.33], panes: [WARM, null, WARM], bulb: 1 });
  for (const [a, b] of [[-39.4, -34], [-32, -26.6]]) fence("x", 22.15, a, b);
  for (const a of [-39.4, -26.6]) fence("z", a, 22.15, 26);
  fence("x", 25.55, 27.7, 38.7);
  for (const x of [27.7, 38.7]) fence("z", x, 22.15, 25.55);
  for (let i = 0; i < 9; i++) green(shrub(120 + i, { size: 0.7, bloom: i % 3 ? void 0 : "raya", low: true }), 28.6 + i * 1.15, LOW, 26, i, 1.1 + r() * 0.4);
  for (const [a, b] of [[22.4, 27.6], [38.6, 46]]) fence("x", 17, a, b);

  const [sx, sz] = [33, 8.6], W = 4.2, D = 3.4, F = 0.45, H = 2.9;
  box("plain", [sx - W - 0.5, LOW, sz - D - 0.3], [sx + W + 0.5, LOW + F, sz + D + 2], [0.5, 0.5, 0.46]);
  for (let i = 0; i < 2; i++) box("plain", [sx - 1.6, LOW, sz + D + 2 + i * 0.32], [sx + 1.6, LOW + F - (i + 1) * 0.15, sz + D + 2.32 + i * 0.32], [0.46, 0.46, 0.42]);
  box("plain", [sx - W, LOW + F, sz - D], [sx + W, LOW + F + H, sz + D], WALL);
  for (const x of [-W, -1.6, 1.6, W]) box("plain", [sx + x - 0.1, LOW + F, sz + D + 1.6], [sx + x + 0.1, LOW + F + H - 0.3, sz + D + 1.8], WALL);
  for (const [half, y, tall, deep] of [[W + 1.1, LOW + F + H - 0.28, 1.5, D + 2.3], [2.5, LOW + F + H + 1.1, 1.5, 2.3]]) for (const [a, b, u, v] of [[-1, 0, half, deep], [1, 0, half, deep], [0, -1, deep, half], [0, 1, deep, half]]) {
    const top = half > 3 ? 0.38 : 0.02;
    slope((p, q) => {
      const k = top + (1 - top) * q, along = (p - 0.5) * 2;
      return a ? [sx + a * half * k, y + tall * (1 - q), sz + 0.7 + along * deep * k] : [sx + along * half * k, y + tall * (1 - q), sz + 0.7 + b * deep * k];
    }, 0, 1, 0, 1, TEAL);
  }
  lathe([sx, LOW + F + H + 2.55, sz + 0.7], [[0, 0], [0.16, 0.06], [0.1, 0.2], [0.18, 0.36], [0, 0.6]], [0.75, 0.6, 0.2]);
  for (const x of [-2.9, 2.9]) pane(sx + x, LOW + F + 1.45, sz + D, 1.1, 1.3, [0.62, 0.95, 0.66], [0.5, 0.56, 0.5]);
  light([sx, LOW + F + 1.1, sz + D + 0.012], 1.5, 2.2, [0.9, 0.98, 0.78]);
  lit.add(new THREE.BoxGeometry(1.1, 0.05, 0.06), mat4([sx, LOW + F + H - 0.42, sz + D + 1]), { tint: [5, 6, 5] });
  sign(2.3, 0.5, [sx, LOW + F + H - 0.42, sz + D + 1.83], 0, (g, w, h) => {
    g.fillStyle = "#0f4a38";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f2e4b4";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 ${h * 0.56}px Georgia,serif`;
    g.fillText("SURAU", w * 0.34, h * 0.54);
    g.font = `600 ${h * 0.66}px 'Noto Naskh Arabic','Geeza Pro',serif`;
    g.fillText("سوراو", w * 0.77, h * 0.5);
  });
  for (const x of [-3.3, -3, -2.6]) box("plain", [sx + x, LOW, sz + D + 2.5], [sx + x + 0.11, LOW + 0.05, sz + D + 2.76], [0.2 + r() * 0.3, 0.16, 0.12]);

  const [tx, tz] = [33, 23.5];
  for (const x of [-2.3, 2.3]) for (const z of [-1.15, 1.35]) pipe([tx + x, LOW + 1.2, tz + z], 0.025, 0.025, 2.4, STEEL, { n: 6 });
  slope((u, v) => [u, LOW + 2.75 - v * 0.16, tz + 0.1 + v], tx - 2.6, tx + 2.6, 0, 1.6, [0.62, 0.16, 0.12]);
  slope((u, v) => [u, LOW + 2.75 - v * 0.16, tz + 0.1 - v], tx - 2.6, tx + 2.6, 0, 1.6, [0.62, 0.16, 0.12]);
  for (let i = 0; i < 13; i++) box("plain", [tx - 2.6 + i * 0.4, LOW + 2.25, tz - 1.52], [tx - 2.6 + (i + 1) * 0.4, LOW + 2.49, tz - 1.5], i % 2 ? [0.72, 0.7, 0.62] : [0.62, 0.14, 0.1]);
  lit.add(new THREE.BoxGeometry(1.2, 0.04, 0.05), mat4([tx, LOW + 2.5, tz + 0.1]), { tint: [6, 5.4, 4] });
  box("plain", [tx - 1.9, LOW + 0.84, tz - 0.75], [tx + 1.9, LOW + 0.88, tz + 0.1], STEEL);
  box("plain", [tx - 1.9, LOW + 0.12, tz - 0.77], [tx + 1.9, LOW + 0.84, tz - 0.75], [0.2, 0.34, 0.5]);
  for (const x of [-1.8, 1.8]) for (const z of [-0.7, 0.05]) pipe([tx + x, LOW + 0.42, tz + z], 0.022, 0.022, 0.84, STEEL, { n: 6 });
  lathe([tx + 1, LOW + 0.9, tz - 0.3], [[0, 0], [0.16, 0.02], [0.34, 0.17], [0.36, 0.18]], [0.06, 0.06, 0.065], 22);
  lathe([tx + 1, LOW + 1.01, tz - 0.3], [[0, 0], [0.27, 0]], [0.34, 0.2, 0.05], 20);
  for (const [k, x, c] of [[0, -1.35, [0.72, 0.42, 0.12]], [1, -0.65, [0.66, 0.3, 0.1]], [2, 0.05, [0.8, 0.6, 0.24]]]) {
    box("plain", [tx + x - 0.27, LOW + 0.88, tz - 0.6], [tx + x + 0.27, LOW + 0.9, tz - 0.1], [0.62, 0.64, 0.66]);
    for (let i = 0; i < 16; i++) add("plain", new THREE.CapsuleGeometry(0.032, k === 1 ? 0.03 : 0.085, 3, 7), [tx + x - 0.2 + (i % 4) * 0.13 + r() * 0.02, LOW + 0.935 + (i > 11 ? 0.05 : 0), tz - 0.52 + (i >> 2) % 3 * 0.15 + r() * 0.02], c.map((v) => v * (0.8 + r() * 0.35)), r() * 3, 1, 0, PI / 2);
  }
  for (let i = 0; i < 5; i++) pipe([tx + 1.55 + (i % 2) * 0.13, LOW + 0.95, tz - 0.6 + i * 0.1], 0.04, 0.045, 0.13, [0.6, 0.32, 0.12], { n: 9 });
  pipe([tx + 2.1, LOW + 0.3, tz + 0.5], 0.17, 0.17, 0.6, [0.5, 0.1, 0.08], { n: 14 });
  sign(2.7, 0.46, [tx, LOW + 0.5, tz - 0.785], PI, (g, w, h) => {
    g.fillStyle = "#f7d23e";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#b3161c";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 ${h * 0.46}px Verdana,sans-serif`;
    g.fillText("PISANG GORENG", w / 2, h * 0.34);
    g.font = `700 ${h * 0.26}px Verdana,sans-serif`;
    g.fillStyle = "#123a6a";
    g.fillText("KELEDEK · CEMPEDAK · TEH", w / 2, h * 0.76);
  });
  for (const [x, z] of LANE.stools) {
    lathe([x, LOW, z], [[0.17, 0], [0.13, 0.42], [0.18, 0.44], [0.18, 0.47], [0, 0.47]], [0.1, 0.24, 0.5], 12);
  }

  for (const [a, b, c, d] of [[-36, 3, -24, 3.05], [-36, 14.95, -24, 15], [-36, 3, -35.95, 15], [-24.05, 3, -24, 15], [-36, 8.98, -24, 9.03], [-30.02, 3, -29.98, 15]]) box("plain", [a, LOW - 0.02, b], [c, LOW + 0.012, d], [0.5, 0.5, 0.46]);
  for (const x of [-36.3, -23.7]) pipe([x, LOW + 0.8, 9], 0.03, 0.03, 1.6, STEEL, { n: 7 });
  for (let i = 0; i < 4; i++) wire([-36.3, LOW + 1.55 - i * 0.13, 9], [-23.7, LOW + 1.55 - i * 0.13, 9], 0.06);

  for (const [x, s] of [[-41.9, 1], [45.9, -1]]) {
    for (const z of [18, 19.6, 21.2]) {
      if (s > 0) for (let i = 0; i < 4; i++) box("plain", [x - 0.03, LOW + 0.72, z - 0.72 + i * 0.36], [x + 0.03, LOW + 0.96, z - 0.36 + i * 0.36], i % 2 ? [0.72, 0.7, 0.66] : [0.66, 0.1, 0.06]);
      for (const k of [-0.6, 0.6]) pipe([x, LOW + 0.5, z + k], 0.025, 0.025, 1, STEEL, { n: 6 });
      if (s < 0) for (const y of [0.1, 0.9, 1.5]) box("plain", [x - 0.02, LOW + y, z - 0.8], [x + 0.02, LOW + y + 0.05, z + 0.8], STEEL);
      if (s < 0) for (let i = 0; i < 8; i++) pipe([x, LOW + 0.85, z - 0.75 + i * 0.21], 0.011, 0.011, 1.5, STEEL, { n: 5 });
    }
    if (s > 0) lit.add(new THREE.SphereGeometry(0.07, 8, 6), mat4([x, LOW + 1.08, 19.6]), { tint: [6, 2.6, 0.4] });
  }
  for (const [x, z, k] of [[-20, 16.3, 0.5], [-38.6, 16, 0.6], [40, 23.4, 0.7]]) green(dusun(round(60 + x), true), x, LOW, z, x, 0.8 + k * 0.3);
  green(nyiur(6, 10, 1.3, true), -21.6, LOW, 23.6, 1, 1);
  green(nyiur(9, 9, 1.5, true), 28.3, LOW, 15.6, 3, 1);
  green(banana(9, { fruit: true }), -41, LOW, 23.6, 0, 1);
  green(banana(12, { low: true }), 38.2, LOW, 15, 2, 1);
  for (let i = 0; i < 12; i++) green(shrub(90 + i, { size: 0.6, bloom: i % 2 ? "raya" : void 0, low: true }), i < 6 ? -38.8 + i * 0.8 : 26.3 + sin(i) * 0.2, LOW, i < 6 ? 22.6 : 9 + (i - 6) * 1.1, i, 0.9 + r() * 0.4);
  for (const [x, z] of [[37.9, 13.6], [28.1, 13.4], [-31.2, 22.9]]) lathe([x, LOW, z], [[0.14, 0], [0.24, 0.3], [0.2, 0.36], [0, 0.33]], [0.42, 0.18, 0.1], 14), green(pandan(round(x + 50)), x, LOW + 0.3, z, 0, 0.5);
  return boards;
}
