import * as THREE from "three";
import { devout, still } from "./devout.js";
import { loadHero } from "./hero.js";
import { BUD, box, face, lathe, palace, strip } from "./istana.js";
import { GB, mat4 } from "./kit.js";
import { picture } from "./load.js";
import { rng } from "./noise.js";
import { MOVES } from "./parkour.js";
import { reacting } from "./poses.js";
import { trouble } from "./wanted.js";
import { say } from "./words.js";
const { min, max, abs, sin, cos, hypot, atan2, sign, floor, round, tan, PI } = Math, V3 = THREE.Vector3, mix = (a, b, t) => a + (b - a) * t;
const CX = -10.6, CZ = -142, TOP = 6.8, FL = 3.06, BAY = 3.9, HALF = BAY * 8.5, FRONT = 8.6, BACK = -12;
const LOFT = 6.9, END = 17.55, MID = -2.8, WALL = 25.35, HATCH = { x: -31.4, z0: -5.8, z1: -3.95 }, SILL = 8.1;
const BEAMS = [[-END - 0.4, END - 0.1, 1.3, 1.9], [-END + 0.1, END - 0.1, -6.1, -5.5], [-12, -11.4, -5.5, 1.3], [-0.3, 0.3, -5.5, 1.3], [11.4, 12, -5.5, 1.3]];
const ROOMS = { hall: [-END, END, BACK, FRONT], meet: [-HALF, -END, MID, FRONT], nobat: [-HALF, -END, BACK, MID], books: [END, WALL, BACK, MID], gold: [WALL, HALF, BACK, MID], sit: [END, WALL, MID, FRONT], bed: [WALL, HALF, MID, FRONT] };
const VIEWS = [
  ["hall", "meet", -END, -0.3, -END, 1.9], ["hall", "nobat", -END, -6.9, -END, -4.7], ["hall", "books", END, -6.9, END, -4.7], ["hall", "sit", END, -0.3, END, 1.9],
  ["books", "gold", WALL, -6.9, WALL, -4.7], ["sit", "bed", WALL, -0.3, WALL, 1.9], ["hall", "loft", -END, 0.5, -END, 2.7],
  ["hall", "out", -17.2, FRONT, 17.2, FRONT], ["hall", "out", -END, BACK, END, BACK], ["meet", "out", -HALF, FRONT, -END, FRONT], ["meet", "out", -HALF, MID, -HALF, FRONT],
  ["nobat", "out", -HALF, BACK, -END, BACK], ["nobat", "out", -HALF, BACK, -HALF, MID], ["books", "out", END, BACK, WALL, BACK]
];
const PEOPLE = [
  { room: "books", who: "beras", at: [20.2, -10.2], turn: 0.35, pose: "read", skin: [0.92, 0.84, 0.78], cloth: [0.75, 0.86, 0.8], name: "Encik Yusuf, palace scribe", lines: ["I copy one page a day. A tired hand makes mistakes.", "We wrap each book in cloth. The damp here eats paper faster than rats do.", "Tales of old heroes are for reading aloud. Come back some evening and listen."] },
  { room: "nobat", who: "rempah", at: [-26.35, -4.75], turn: PI / 2, pose: "rest", skin: [0.8, 0.72, 0.66], cloth: [1.05, 0.82, 0.3], name: "Pak Leman, nobat drummer", lines: ["When the nobat plays, a Sultan is being honoured. We don’t play for dancing.", "My father had this drum before me. My son will have it after me.", "Please don’t touch the drums. Not even to see if they’re dusty."] },
  { room: "gold", who: "awang", at: [27.3, -8], turn: -0.9, guard: true, skin: [0.86, 0.78, 0.72], name: "Megat, treasury guard", lines: ["You have seen it. Now go, before I have to shout.", "I count the chests every night. The number never changes, and it had better not."] },
  { room: "hall", who: "dara", at: [16.7, 3], turn: -1.2, name: "Dayang Seri, keeper of the curtain", lines: ["Behind this curtain are the Sultan’s own rooms. Nobody goes in uncalled.", "If the curtain is closed, the answer is no. It is always closed."] }
];
const RUNGS = [[-5.45, 0], [-5.3, 0], [-4.62, 5.4], [-4.5, 6.35], [-4.2, 6.68], [-3.45, LOFT]].map(([z, y]) => new V3(CX + HATCH.x, TOP + FL + y, CZ + z));
const LENGTHS = RUNGS.reduce((a, p, i) => i ? [...a, a[i - 1] + p.distanceTo(RUNGS[i - 1])] : [0], []), LONG = LENGTHS.at(-1), GRIP = [[-1, 1], [0.02, 0.64], [0.32, 0.5], [0.75, 0.34], [1.25, 0.16], [1.8, 0]];
const read = (t, x) => {
  let i = 1;
  while (i < t.length - 1 && x > t[i][0]) i++;
  const [a, b] = t[i - 1], [c, d] = t[i];
  return b + (d - b) * min(1, max(0, (x - a) / (c - a)));
};

const CELL = { red: [0, 0, 256, 256], indigo: [256, 0, 256, 256], green: [512, 0, 256, 256], yellow: [768, 0, 256, 256], chart: [0, 256, 512, 512], pages: [512, 256, 512, 384], mat: [0, 768, 256, 256], cover: [256, 768, 256, 256], tekat: [512, 640, 256, 384], chess: [768, 640, 256, 256], sheet: [768, 896, 256, 128] };
function painted() {
  const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 }), g = c.getContext("2d"), r = rng(88);
  const inside = (k, draw) => {
    const [x, y, w, h] = CELL[k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    draw(w, h);
    g.restore();
  }, fill = (s, ...a) => {
    g.fillStyle = s;
    g.fillRect(...a);
  }, shape = (s, pts) => {
    g.fillStyle = s;
    g.beginPath();
    pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
    g.fill();
  }, line = (s, w, pts) => {
    g.strokeStyle = s;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
    g.stroke();
  }, star = (s, x, y, a, b, n = 8) => shape(s, Array.from({ length: n * 2 }, (_, i) => [x + sin(i * PI / n) * (i % 2 ? b : a), y + cos(i * PI / n) * (i % 2 ? b : a)]));
  for (const [k, base] of [["red", "#8e1a18"], ["indigo", "#23305e"], ["green", "#1f5138"], ["yellow", "#d9a020"]]) inside(k, (w, h) => {
    const gold = k === "yellow" ? "#8a4a10" : "#e2b04a";
    fill(base, 0, 0, w, h);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) star(gold, x * 48 + (y % 2) * 24 + 8, 52 + y * 38, 13, 6);
    for (const y of [0, h - 34]) {
      fill(gold, 0, y, w, 3);
      fill(gold, 0, y + 31, w, 3);
      for (let x = 0; x < 11; x++) shape(gold, [[x * 24, y + 30], [x * 24 + 12, y + 5], [x * 24 + 24, y + 30]]);
    }
    for (let y = 0; y < h; y += 2) fill("rgba(0,0,0,.13)", 0, y, w, 1);
  });
  inside("chart", (w, h) => {
    fill("#d8bf8c", 0, 0, w, h);
    for (let i = 0; i < 500; i++) fill(`rgba(120,80,30,${r() * 0.09})`, r() * w, r() * h, r() * 30, r() * 30);
    const land = (pts) => {
      shape("#a98447", pts);
      line("#4a2c14", 4, [...pts, pts[0]]);
    }, coast = (a, b, k) => Array.from({ length: 15 }, (_, i) => [mix(a[0], b[0], i / 14) + (r() - 0.5) * k, mix(a[1], b[1], i / 14) + (r() - 0.5) * k]);
    land([...coast([170, 0], [410, 420], 24), [450, 400], ...coast([460, 330], [400, 0], 26)]);
    land([[0, 130], ...coast([20, 120], [350, 512], 30), [0, 512]]);
    for (let i = 0; i < 9; i++) line("rgba(110,40,20,.55)", 1.5, [[220, 300], [220 + cos(i * 0.7) * 600, 300 + sin(i * 0.7) * 600]]);
    star("#8e1a18", 460, 462, 38, 9);
    star("#23305e", 460, 462, 22, 6);
    star("#8e1a18", 318, 268, 13, 5, 5);
    for (const [x, y] of [[250, 250], [170, 180], [330, 410]]) {
      shape("#3a2412", [[x - 16, y], [x + 16, y], [x + 10, y + 8], [x - 10, y + 8]]);
      shape("#efe2c0", [[x, y - 2], [x, y - 24], [x + 14, y - 4]]);
    }
    g.strokeStyle = "#5a3416";
    g.lineWidth = 9;
    g.strokeRect(10, 10, w - 20, h - 20);
  });
  const text = (x0, x1, y0, y1, gap) => {
    for (let y = y0; y < y1; y += gap) for (let x = x1; x > x0;) {
      const l = 5 + r() * 15;
      line("#241812", 2.2, [[x, y + r() * 3], [x - l * 0.5, y + 4 + r() * 3], [max(x0, x - l), y + r() * 3]]);
      if (r() > 0.5) fill("#241812", x - l * 0.5, y + (r() > 0.5 ? -5 : 10), 2.5, 2.5);
      x -= l + 4;
    }
  };
  inside("pages", (w, h) => {
    fill("#e6d6ae", 0, 0, w, h);
    for (const s of [0, 1]) {
      const x = s * w / 2;
      fill("#8e1a18", x + 22, 26, 212, h - 52);
      fill("#dba93e", x + 30, 34, 196, h - 68);
      fill("#23305e", x + 36, 40, 184, h - 80);
      for (let i = 0; i < 11; i++) for (const y of [57, h - 57]) star("#e2b04a", x + 48 + i * 16, y, 7, 3, 5);
      for (let i = 0; i < 15; i++) for (const u of [47, 209]) star("#c8503a", x + u, 78 + i * 16, 6, 3, 5);
      fill("#efe3c2", x + 60, 76, 136, h - 152);
      text(x + 68, x + 188, 92, h - 92, 21);
      shape("#dba93e", [[x + (s ? 234 : 22), h / 2 - 50], [x + (s ? 252 : 4), h / 2], [x + (s ? 234 : 22), h / 2 + 50]]);
    }
    const f = g.createLinearGradient(w / 2 - 40, 0, w / 2 + 40, 0);
    f.addColorStop(0, "transparent");
    f.addColorStop(0.5, "rgba(50,30,10,.6)");
    f.addColorStop(1, "transparent");
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
  });
  inside("sheet", (w, h) => {
    fill("#e6d6ae", 0, 0, w, h);
    text(18, w - 18, 18, h - 14, 18);
  });
  inside("mat", (w, h) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const on = (x + y) % 2, d = (abs(x - 7.5) + abs(y - 7.5) | 0) % 5 === 0;
      fill(d ? on ? "#8a3a22" : "#74301c" : on ? "#c9a468" : "#a98449", x * 16, y * 16, 15, 15);
    }
  });
  inside("cover", (w, h) => {
    fill("#5e2417", 0, 0, w, h);
    g.strokeStyle = "#c8923a";
    g.lineWidth = 7;
    g.strokeRect(18, 18, w - 36, h - 36);
    star("#c8923a", w / 2, h / 2, 56, 34, 10);
    star("#5e2417", w / 2, h / 2, 30, 18, 10);
  });
  inside("tekat", (w, h) => {
    fill("#4a1020", 0, 0, w, h);
    g.lineCap = "round";
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      line("#e2b04a", 6, Array.from({ length: 24 }, (_, i) => [w / 2 + s * (18 + 36 * sin(i / 23 * PI) + (k % 2) * 34 * i / 23), h - 40 - k * 78 - i * 3.2]));
      star("#f0c860", w / 2 + s * 70, h - 90 - k * 78, 17, 8, 6);
    }
    line("#e2b04a", 6, [[w / 2, h - 30], [w / 2, 46]]);
    star("#f0c860", w / 2, 46, 26, 12);
    g.strokeStyle = "#e2b04a";
    g.lineWidth = 9;
    g.strokeRect(11, 11, w - 22, h - 22);
  });
  inside("chess", (w, h) => {
    fill("#5a3018", 0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) fill((x + y) % 2 ? "#3a1c0e" : "#c89a58", 12 + x * 29, 12 + y * 29, 29, 29);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export { BACK, BAY, CX, CZ, FL, FRONT, HALF, LOFT, TOP };
export async function loadRooms({ renderer, S, world, folk, M, root, hall, land, outer, see, many, one, planks, plank, drape, pillow, roofed, ground, pad, wallBox, post, skin, plain, base, POST, DARK, CARVE, HW, YEL, RED }) {
  const warm = [0.5, 0.21, 0.065], art = skin({ ...plain, map: painted(), normalMap: base.normalMap, roughness: 0.9 }, "prop", { shade: 1, glow: warm });
  const bright = skin({ ...plain, color: new THREE.Color(1, 0.46, 0.05), metalness: 0.62, roughness: 0.34 }, "prop", { shade: 1, glow: [0.26, 0.13, 0.03] });
  const mats = { wood: M.hall, carve: M.hallCarve, gold: bright, cloth: M.cloth, art }, r = rng(1511), ONE = [1, 1, 1], IRON = [0.8, 0.95, 1.2], SILVER = [0.6, 1.25, 9], BRONZE = [0.42, 0.42, 0.8], TEAK = [0.8, 0.55, 0.4], INDIGO = [0.05, 0.075, 0.16], CREAM = [0.62, 0.5, 0.32];
  const Z = {}, kits = {}, zone = (n) => {
    Z[n] = { at: n === "hall" ? hall : new THREE.Group(), folk: new THREE.Group() };
    if (n !== "hall") root.add(Z[n].at);
    outer.add(Z[n].folk);
    return kits[n] = Object.fromEntries(Object.keys(mats).map((k) => [k, new GB()]));
  };
  for (const n of [...Object.keys(ROOMS), "loft", "walls"]) zone(n);

  const cell = (k, u, v) => {
    const [x, y, w, h] = CELL[k];
    return [(x + 1 + u * (w - 2)) / 1024, 1 - (y + 1 + (1 - v) * (h - 2)) / 1024];
  };
  const mapped = (g, k, n = 1) => {
    const U = g.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, ...cell(k, U.getX(i) * n, U.getY(i)));
    return g;
  };
  const quad = (o, pts, k, tint = ONE) => face(o.art, pts, [[0, 0], [1, 0], [1, 1], [0, 1]].map((v) => cell(k, ...v)), tint);
  const CLOTHS = ["mat", "red", "yellow", "indigo", "green"];
  const sheet = (o, x, y, z, w, d, k, ry = 0, tint = ONE) => {
    const n = CLOTHS.includes(k) ? max(1, round(w / 1.3)) : 1, m = CLOTHS.includes(k) ? max(1, round(d / 1.3)) : 1, at = (i, j) => {
      const a = w * (i / n - 0.5), b = d * (j / m - 0.5);
      return [x + a * cos(ry) + b * sin(ry), FL + y, z + b * cos(ry) - a * sin(ry)];
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) quad(o, [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], k, tint);
  };
  const wrap = (o, x, y, z, w, h, d, k, ry = 0, tint = ONE) => o.art.add(mapped(new THREE.BoxGeometry(w, h, d), k), mat4([x, FL + y, z], ry), { tint });
  const wood = (o, x, y, z, w, h, d, tint = TEAK, ...a) => box(o.wood, x, FL + y, z, w, h, d, tint, ...a);
  const gilt = (o, x, y, z, w, h, d, tint = ONE, ...a) => box(o.gold, x, FL + y, z, w, h, d, tint, ...a);
  const turned = (o, x, y, z, k, prof, tint = ONE, segs = 14) => lathe(o, x, FL + y, z, k, prof, tint, segs);
  const lying = (gb, x, y, z, prof, tint, { ry = 0, rx = 0, rz = PI / 2, segs = 14 } = {}) => gb.add(new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(...p)), segs), mat4([x, FL + y, z], ry, 1, rx, rz), { tint });
  const block = (x, z, w, d, h) => wallBox(x - w / 2, z, x + w / 2, z, d, FL - 0.1, FL + h);
  const cushion = (o, x, y, z, w, h, d, tint) => pillow(x, FL + y, z, w, h, d, tint, o.cloth);
  const hang = (o, a, b, y, drop, sag, tint, n) => drape(a, b, FL + y, drop, sag, tint, n, o.cloth);
  const frieze = (o, x0, z0, x1, z1, y0, y1, tint = CARVE) => strip(o.carve, 1, (t) => [mix(x0, x1, t), mix(z0, z1, t)], () => FL + y0, () => FL + y1, tint, y1 - y0, FL + y0);
  const PLATE = [[0, 0], [0.2, 0], [0.1, 0.06], [0.1, 0.12], [0.34, 0.2], [0.36, 0.24], [0, 0.21]], URN = [[0, 0], [0.13, 0], [0.1, 0.05], [0.24, 0.2], [0.24, 0.34], [0.1, 0.46], [0.08, 0.56], [0.14, 0.62], [0.05, 0.66], [0.03, 0.74], [0, 0.78]], CUP = [[0, 0], [0.1, 0], [0.05, 0.05], [0.06, 0.1], [0.14, 0.2], [0.13, 0.21], [0, 0.12]];
  const table = (o, x, z, w, d, h = 0.32) => {
    wood(o, x, h - 0.04, z, w, 0.08, d, [0.9, 0.6, 0.42]);
    for (const s of [-1, 1]) {
      frieze(o, x - w / 2 + 0.05, z + s * (d / 2 - 0.06), x + w / 2 - 0.05, z + s * (d / 2 - 0.06), 0.02, h - 0.08);
      frieze(o, x + s * (w / 2 - 0.06), z - d / 2 + 0.05, x + s * (w / 2 - 0.06), z + d / 2 - 0.05, 0.02, h - 0.08);
    }
    block(x, z, w, d, h);
  };
  const dais = (o, x, z, w, d, h) => {
    wood(o, x, h / 2, z, w, h, d);
    for (const s of [-1, 1]) {
      frieze(o, x - w / 2, z + s * (d / 2 + 0.01), x + w / 2, z + s * (d / 2 + 0.01), 0.01, h - 0.02, [1.6, 1.15, 0.6]);
      frieze(o, x + s * (w / 2 + 0.01), z - d / 2, x + s * (w / 2 + 0.01), z + d / 2, 0.01, h - 0.02, [1.6, 1.15, 0.6]);
      gilt(o, x, h, z + s * d / 2, w, 0.03, 0.05);
      gilt(o, x + s * w / 2, h, z, 0.05, 0.03, d);
    }
  };
  const spear = (o, x, z, h = 2.9, tint = [0.5, 0.34, 0.25]) => {
    wood(o, x, h / 2, z, 0.045, h, 0.045, tint);
    turned(o.gold, x, h - 0.04, z, 0.5, [[0, 0], [0.05, 0.02], [0.13, 0.2], [0, 0.75]], IRON, 4);
    turned(o.cloth, x, h - 0.2, z, 1, [[0.03, 0.16], [0.07, 0], [0, 0]], RED, 8);
  };
  const keris = (o, x, y, z, along) => {
    const w = (u, v, a, b, tint, gb = o.wood) => box(gb, along ? x : x + u, FL + y + v, along ? z + u : z, along ? 0.03 : a, b, along ? a : 0.03, tint);
    w(0, 0, 0.36, 0.05, [0.5, 0.25, 0.14]);
    w(0.19, 0.01, 0.05, 0.16, [0.55, 0.28, 0.15]);
    w(0.27, 0.03, 0.12, 0.035, ONE, o.gold);
    w(0.33, 0.06, 0.035, 0.08, ONE, o.gold);
    w(-0.18, 0, 0.03, 0.06, ONE, o.gold);
  };
  const jars = [], chests = {}, chestW = new GB(), chestG = new GB();
  const store = (name, kind, x, z, k, y = 0, ry = x * 3) => {
    jars.push([name, kind, mat4([x, FL + y, z], ry, k)]);
    if (y > 0.1) return;
    if (kind === "crate") wallBox(x - cos(ry) * 0.4 * k, z + sin(ry) * 0.4 * k, x + cos(ry) * 0.4 * k, z - sin(ry) * 0.4 * k, 0.4 * k, FL - 0.1, FL + 0.34 * k);
    else post(x, z, 0.13 * k + 0.02, FL - 0.1, FL + ({ basket: 0.2, vase: 0.44 }[kind] ?? 0.31) * k);
  };
  box(chestW, 0, 0.24, 0, 1, 0.48, 0.56, ONE);
  chestW.add(new THREE.CylinderGeometry(0.28, 0.28, 1, 10, 1, false, 0, PI), mat4([0, 0.48, 0], 0, [1, 0.62, 1], 0, PI / 2), { tint: ONE });
  for (const x of [-0.49, -0.24, 0.24, 0.49]) {
    box(chestG, x, 0.25, 0, 0.035, 0.5, 0.58, ONE);
    chestG.add(new THREE.CylinderGeometry(0.288, 0.288, 0.035, 10, 1, false, 0, PI), mat4([x, 0.48, 0], 0, [1, 0.62, 1], 0, PI / 2), { tint: ONE });
  }
  box(chestG, 0, 0.44, 0.29, 0.13, 0.16, 0.03, ONE);
  const chest = (n, x, z, k = 1, ry = 0, y = 0, c = [1, 0.6, 0.42]) => {
    (chests[n] ??= []).push({ m: mat4([x, FL + y, z], ry, k), c: new THREE.Color(...c) });
    if (!y) wallBox(x - cos(ry) * k / 2, z + sin(ry) * k / 2, x + cos(ry) * k / 2, z - sin(ry) * k / 2, 0.58 * k, FL - 0.1, FL + 0.64 * k);
  };

  const W = kits.walls, tone = (a = 0.62, b = 0.95) => {
    const g = a + r() * (b - a);
    return [g, g * 0.78, g * 0.6];
  };
  const DIM = [0.7, 0.55, 0.4], partition = (cross, at, a, b, door) => {
    const put = (gb, u, y, o, w, h, d, tint) => cross ? box(gb, at + o, FL + y, u, d, h, w, tint) : box(gb, u, FL + y, at + o, w, h, d, tint);
    const boards = (u0, u1, y0, y1) => {
      const n = max(1, round((u1 - u0) / 0.5)), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) put(W.wood, u0 + w * (i + 0.5), (y0 + y1) / 2, (i % 2) * 0.012, w, y1 - y0, 0.09, tone());
      put(W.wood, (u0 + u1) / 2, (y0 + y1) / 2, 0, u1 - u0, y1 - y0, 0.05, DARK);
    }, vine = (u0, u1, y0, y1, o = 0.075, c = CARVE) => {
      for (const s of [-o, o]) cross ? frieze(W, at + s, u0, at + s, u1, y0, y1, c) : frieze(W, u0, at + s, u1, at + s, y0, y1, c);
    }, solid = (u0, u1, y0, y1) => cross ? wallBox(at, u0, at, u1, 0.24, FL + y0, FL + y1) : wallBox(u0, at, u1, at, 0.24, FL + y0, FL + y1);
    const run = (u0, u1) => {
      boards(u0, u1, 0, 3);
      vine(u0 + 0.12, u1 - 0.12, 0.2, 1);
      if (u1 - u0 > 1.5) vine((u0 + u1) / 2 - 0.7, (u0 + u1) / 2 + 0.7, 1.35, 2.75, 0.075, DIM);
      solid(u0, u1, -0.4, 6.4);
    }, half = 1.05;
    if (door === undefined) run(a, b);
    else {
      run(a, door - half);
      run(door + half, b);
      solid(door - half, door + half, 3, 6.4);
      for (const s of [-1, 1]) {
        put(W.wood, door + s * (half + 0.02), 1.5, 0, 0.2, 3, 0.3, POST);
        put(W.gold, door + s * (half + 0.02), 0.06, 0, 0.24, 0.12, 0.34, ONE);
        put(W.gold, door + s * (half + 0.02), 2.9, 0, 0.24, 0.08, 0.34, ONE);
        const arch = [[0, 3], [0, 2.35], [0.12, 2.5], [0.16, 2.72], [0.42, 2.8], [0.6, 2.95], [half, 3]].map(([u, y]) => {
          const v = door + s * (half - u);
          return cross ? [at, FL + y, v] : [v, FL + y, at];
        });
        face(W.carve, arch, [[0, 1], [0, 0.2], [0.1, 0.35], [0.15, 0.6], [0.4, 0.7], [0.6, 0.9], [1, 1]], CARVE);
      }
      put(W.wood, door, 3.02, 0, half * 2 + 0.5, 0.16, 0.34, POST);
    }
    boards(a, b, 3, 6.62);
    vine(a, b, 3.12, 3.95, 0.09);
    for (const y of [1.15, 4.02, 5.8]) if (y > 3 || door === undefined) put(W.wood, (a + b) / 2, y, 0, b - a, 0.12, 0.2, POST);
    else for (const [u0, u1] of [[a, door - half], [door + half, b]]) put(W.wood, (u0 + u1) / 2, y, 0, u1 - u0, 0.12, 0.2, POST);
  };
  for (const s of [-1, 1]) {
    partition(true, s * END, BACK, -8.8);
    partition(true, s * END, -8.8, MID, -5.8);
    partition(true, s * END, MID, 4.4, 0.8);
    partition(true, s * END, 4.4, FRONT);
    for (let i = 0; i < 4; i++) partition(false, MID, s > 0 ? END + i * BAY : -HALF + i * BAY, s > 0 ? END + (i + 1) * BAY : -HALF + (i + 1) * BAY);
  }
  partition(true, WALL, BACK, -8.8);
  partition(true, WALL, -8.8, MID, -5.8);
  partition(true, WALL, MID, 4.4, 0.8);
  partition(true, WALL, 4.4, FRONT);
  const gate = [1, 2.2, LOFT + 1.9], roofline = (x) => (z0, z1, lo) => strip(W.wood, max(1, round((z1 - z0) / 1.1)), (t) => [x, mix(z0, z1, t)], () => FL + lo, (a, b) => max(FL + lo, roofed(a, b)), [0.55, 0.42, 0.33], 1.6, FL + lo);
  roofline(END)(BACK, FRONT, 6.6);
  roofline(-END)(BACK, gate[0], 6.6);
  roofline(-END)(gate[1], FRONT, 6.6);
  roofline(-END)(gate[0], gate[1], gate[2]);
  for (const z of gate.slice(0, 2)) wood(W, -END, LOFT + 0.95, z, 0.24, 2, 0.16, POST);
  wood(W, -END, gate[2], 1.6, 0.26, 0.16, 1.5, POST);
  const up = (x0, z0, x1, z1, y0 = LOFT - 0.5) => wallBox(x0, z0, x1, z1, 0.24, FL + y0, FL + 8.6);
  up(END, -SILL, END, SILL);
  up(-END, -SILL, -END, gate[0]);
  up(-END, gate[1], -END, SILL);
  up(-HALF, -SILL, -HALF, SILL);
  for (const s of [-1, 1]) up(-HALF, s * SILL, -END, s * SILL);

  const under = new GB();
  for (const [x0, x1, z0, z1] of [[-HALF, HATCH.x - 0.7, BACK, FRONT], [HATCH.x - 0.7, HATCH.x + 0.7, BACK, HATCH.z0], [HATCH.x - 0.7, HATCH.x + 0.7, HATCH.z1, FRONT], [HATCH.x + 0.7, -END, BACK, FRONT], [END, HALF, BACK, FRONT]]) {
    plank(under, x0, x1, z0, z1, FL + 6.58, 0.5);
    if (x0 < 0) plank(kits.loft.wood, x0, x1, max(z0, -SILL), min(z1, SILL), FL + LOFT, 0.5);
  }
  one(Z.walls.at, under, M.hall);
  const L = kits.loft, { x: HX, z0: HZ0, z1: HZ1 } = HATCH;
  for (const s of [-1, 1]) {
    wood(kits.nobat, HX + s * 0.72, 6.74, (HZ0 + HZ1) / 2, 0.1, 0.34, HZ1 - HZ0, DARK);
    wood(kits.nobat, HX, 6.74, s > 0 ? HZ1 + 0.02 : HZ0 - 0.02, 1.5, 0.34, 0.1, DARK);
    strip(L.wood, 12, (t) => [mix(-HALF, -END, t), s * SILL], () => FL + LOFT, roofed, [0.5, 0.39, 0.3], 1.6);
  }
  strip(L.wood, 12, (t) => [-HALF + 0.1, mix(-SILL, SILL, t)], () => FL + LOFT, roofed, [0.5, 0.39, 0.3], 1.6);

  BEAMS.forEach(([x0, x1, z0, z1]) => wood(W, (x0 + x1) / 2, LOFT - 0.17 - (x1 - x0 < 1 ? 0.012 : 0), (z0 + z1) / 2, x1 - x0, 0.34, z1 - z0, HW));

  const lift = (x, z, y) => palace.loft(who) || who.rung ? y : -Infinity;
  let who = { feet: 0, x: 0, z: 0 };
  const loft = (x0, x1, z0, z1) => pad(x0, x1, z0, z1, LOFT + FL, (x, z) => lift(x, z, TOP + FL + LOFT));
  loft(-HALF, HX - 0.7, -SILL, SILL);
  loft(HX + 0.7, -END, -SILL, SILL);
  loft(HX - 0.7, HX + 0.7, -SILL, HZ0);
  loft(HX - 0.7, HX + 0.7, HZ1, SILL);
  for (const b of BEAMS) loft(...b);

  {
    const o = kits.meet, x = -30.7, z = 0.8;
    dais(o, x, z, 3, 3.4, 0.34);
    pad(x - 1.5, x + 1.5, z - 1.7, z + 1.7, FL + 0.17);
    block(x, z, 3, 3.4, 0.34);
    sheet(o, x, 0.352, z, 2.6, 3, "mat");
    sheet(o, x - 0.1, 0.36, z, 1.5, 1.9, "indigo", PI / 2);
    cushion(o, x - 0.2, 0.47, z, 0.95, 0.22, 1, INDIGO);
    cushion(o, x - 0.75, 0.75, z, 0.28, 0.6, 1.2, RED);
    for (const s of [-1, 1]) cushion(o, x - 0.1, 0.55, z + s * 0.85, 0.8, 0.3, 0.3, RED);
    turned(o.gold, x + 0.75, 0.35, z - 1.1, 0.9, URN);
    turned(o.gold, x + 0.85, 0.35, z + 1.1, 0.85, PLATE);
    quad(o, [[-32.95, FL + 0.9, 3], [-32.95, FL + 0.9, -1.4], [-32.95, FL + 4.2, -1.4], [-32.95, FL + 4.2, 3]], "indigo");
    wood(o, -32.93, 4.25, z, 0.09, 0.1, 4.8, POST);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) spear(o, -32.75, z + s * (2.75 + i * 0.28), 3 - i * 0.12);
    for (const s of [-1, 1]) block(-32.75, z + s * 3, 0.3, 0.9, 3);
    for (const [cx, w, k] of [[-25.4, 6.6, "mat"], [-20.6, 2.6, "mat"]]) sheet(o, cx, 0.012, z, w, 5.4, k);
    sheet(o, -25.1, 0.022, z, 5.6, 2, "red");
    table(o, -25.1, z, 3.4, 1.7, 0.34);
    sheet(o, -25.1, 0.348, z, 1.62, 3.1, "chart", -PI / 2);
    for (const [a, b] of [[-1.5, -0.7], [1.5, 0.7]]) turned(o.gold, -25.1 + a, 0.35, z + b, 0.6, CUP);
    sheet(o, -24, 0.36, z + 0.45, 0.5, 0.3, "sheet", 0.4);
    turned(o.gold, -26.35, 0.345, z + 0.5, 0.34, [[0, 0], [0.2, 0.02], [0.22, 0.25], [0.1, 0.35], [0.03, 0.42], [0, 0.5]]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const cx = -27.7 + i * 1.3;
      cushion(o, cx, 0.12, z + s * 1.75, 0.66, 0.22, 0.62, i % 2 ? INDIGO : RED);
      if (i % 2) turned(o.gold, cx + 0.62, 0.02, z + s * 2.2, 0.42, URN);
    }
    for (const [cx, y] of [[-19.5, 1.95], [-23.4, 1.95], [-27.3, 1.95]]) {
      wood(o, cx, y, MID + 0.2, 1.5, 0.95, 0.06, [0.6, 0.36, 0.24]);
      for (let i = 0; i < 3; i++) keris(o, cx - 0.1 + (i % 2) * 0.15, y + 0.28 - i * 0.28, MID + 0.26, false);
    }
    chest("meet", -21.6, MID + 0.55, 1.15);
    chest("meet", -25.4, MID + 0.55, 1.15);
    for (let i = 0; i < 3; i++) lying(o.cloth, -21.9 + i * 0.28, 0.82, MID + 0.55, [[0, -0.3], [0.05, -0.3], [0.05, 0.3], [0, 0.3]], i % 2 ? YEL : CREAM, { rz: 0, rx: PI / 2 });
    store("vase", "vase", -18.3, 7.8, 2.6);
    store("vase", "vase", -32.4, 7.8, 2.6);
    store("jar", "jar", -29.4, MID + 0.5, 2.2);
    hang(o, [-HALF + 0.3, FRONT - 0.35], [-END - 0.3, FRONT - 0.35], 5, 1.1, 0.7, INDIGO, 30);
  }

  {
    const o = kits.nobat, x = -27.6, z = -6;
    wood(o, x, 0.08, z, 3.6, 0.16, 5, TEAK);
    frieze(o, x + 1.81, z - 2.5, x + 1.81, z + 2.5, 0, 0.16, [1.6, 1.15, 0.6]);
    gilt(o, x + 1.8, 0.165, z, 0.05, 0.03, 5);
    pad(x - 1.8, x + 1.8, z - 2.5, z + 2.5, FL + 0.16);
    sheet(o, x + 0.15, 0.172, z, 4.7, 3.1, "yellow", PI / 2);
    for (const [dz, k] of [[-1.35, 1.25], [0, 1.6]]) {
      const cz = z + dz, cx = x + 0.55;
      turned(o.cloth, cx, 0.16, cz, k, [[0.44, 0], [0.4, 0.1], [0.3, 0.17]], YEL, 18);
      turned(o.gold, cx, 0.16 + 0.05 * k, cz, k, [[0.06, 0], [0.2, 0.06], [0.33, 0.22], [0.36, 0.42], [0.375, 0.42], [0.375, 0.46]], [0.4, 0.42, 0.8], 20);
      turned(o.cloth, cx, 0.16 + 0.5 * k, cz, k, [[0.37, 0], [0.36, 0.02], [0, 0.022]], CREAM, 20);
      for (let i = 0; i < 16; i++) {
        const a = i * PI / 8;
        box(o.cloth, cx + cos(a) * 0.375 * k, FL + 0.16 + 0.36 * k, cz + sin(a) * 0.375 * k, 0.015, 0.26 * k, 0.02, RED, -a);
      }
      post(cx, cz, 0.38 * k, FL, FL + 0.16 + 0.5 * k);
      for (const s of [-1, 1]) lying(o.wood, cx + 0.05, 0.19 + 0.53 * k, cz + s * 0.07, [[0, -0.2], [0.012, -0.2], [0.012, 0.2], [0, 0.2]], [1.2, 0.85, 0.5], { ry: s * 0.25, segs: 6 });
    }
    const DRUM = [[0, -0.36], [0.16, -0.36], [0.17, -0.34], [0.2, -0.12], [0.2, 0.1], [0.15, 0.34], [0.14, 0.36], [0, 0.36]];
    for (const [dx, dz, y] of [[0.75, 1.25, 0.42], [-0.7, 1.9, 0.4]]) {
      lying(o.wood, x + dx, y, z + dz, DRUM.slice(1, -1), [0.85, 0.42, 0.25], { rx: 0, rz: PI / 2, ry: PI / 2 });
      for (const s of [-1, 1]) {
        lying(o.cloth, x + dx, y, z + dz + s * 0.362, [[0, 0], [0.15, 0]], CREAM, { rz: 0, rx: PI / 2 });
        lying(o.gold, x + dx, y, z + dz + s * 0.33, [[0.172, -0.02], [0.172, 0.02]], ONE, { rz: 0, rx: PI / 2 });
        wood(o, x + dx, 0.24, z + dz + s * 0.2, 0.36, 0.16, 0.06, DARK);
      }
      post(x + dx, z + dz, 0.3, FL, FL + 0.6);
    }
    const gx = x - 1.35, gz = z - 0.75;
    for (const s of [-1, 1]) {
      wood(o, gx, 1.25, gz + s * 1.05, 0.14, 2.2, 0.14, POST);
      wood(o, gx, 0.22, gz + s * 1.05, 0.6, 0.12, 0.2, POST);
      turned(o.gold, gx, 2.45, gz + s * 1.05, 0.4, BUD, ONE, 8);
    }
    wood(o, gx, 2.38, gz, 0.16, 0.16, 2.5, POST);
    frieze(o, gx + 0.09, gz - 1, gx + 0.09, gz + 1, 2.42, 2.95, [1.6, 1.15, 0.6]);
    lying(o.gold, gx, 1.32, gz, [[0.56, 0.16], [0.62, 0], [0.6, -0.03], [0.26, -0.05], [0.2, -0.06], [0.14, -0.13], [0, -0.15]], [0.5, 0.48, 0.7], { segs: 32 });
    for (const s of [-1, 1]) box(o.cloth, gx, FL + 2.1, gz + s * 0.26, 0.02, 0.55, 0.02, RED);
    block(gx, gz, 0.4, 2.3, 2.4);
    table(o, x + 1.25, z - 2.05, 0.6, 0.8, 0.5);
    cushion(o, x + 1.25, 0.55, z - 2.05, 0.5, 0.1, 0.74, YEL);
    lying(o.gold, x + 1.12, 0.63, z - 2.05, [[0.012, -0.38], [0.014, 0.2], [0.03, 0.32], [0.09, 0.4]], SILVER, { rz: 0, rx: PI / 2 });
    lying(o.wood, x + 1.38, 0.63, z - 2, [[0.012, -0.24], [0.02, 0.12], [0.055, 0.22]], [0.7, 0.4, 0.24], { rz: 0, rx: PI / 2 });
    wood(o, x - 1.35, 1.1, z + 1.35, 0.045, 1.8, 0.045, [1, 0.6, 0.2]);
    turned(o.cloth, x - 1.35, 0.3, z + 1.35, 1, [[0.035, 0], [0.04, 1.6], [0.03, 1.62]], YEL, 8);
    turned(o.gold, x - 1.35, 1.95, z + 1.35, 0.35, BUD, ONE, 8);
    hang(o, [-HALF + 4, MID - 0.16], [-19, MID - 0.16], 3.9, 1.5, 0.9, YEL, 34);
    for (const [cx, k] of [[-20.6, "red"], [-29.7, "tekat"]]) quad(o, [[cx + 0.8, FL + 0.9, MID - 0.13], [cx - 0.8, FL + 0.9, MID - 0.13], [cx - 0.8, FL + 3, MID - 0.13], [cx + 0.8, FL + 3, MID - 0.13]], k);
    const SX = -29.85;
    for (let i = 0; i < 3; i++) {
      const cz = -3.45 - i * 0.95;
      wood(o, SX, 1.2, cz, 0.07, 2.3, 0.92, [0.62, 0.42, 0.3]);
      for (const s of [-1, 1]) frieze(o, SX + s * 0.045, cz - 0.38, SX + s * 0.045, cz + 0.38, 0.4, 2.1);
      wood(o, SX, 1.25, cz + 0.47, 0.12, 2.5, 0.08, POST);
    }
    block(SX, -4.4, 0.2, 2.9, 2.4);
    const slope = (y) => HZ0 + 0.85 + 0.8 * y / (LOFT + 0.9);
    for (const s of [-1, 1]) wood(o, HX + s * 0.32, (LOFT + 0.9) / 2, slope((LOFT + 0.9) / 2), 0.09, hypot(LOFT + 0.9, 0.8), 0.09, [0.9, 0.65, 0.45], 0, atan2(0.8, LOFT + 0.9));
    for (let y = 0.35; y < LOFT + 0.7; y += 0.32) wood(o, HX, y, slope(y), 0.66, 0.05, 0.06, [1, 0.74, 0.52]);
    chest("nobat", -19.2, BACK + 0.6, 1.2);
    chest("nobat", -20.7, BACK + 0.55, 1);
    lying(o.wood, -20.7, 0.82, BACK + 0.5, DRUM.slice(1, -1), [0.6, 0.32, 0.2]);
    chest("nobat", -31.9, BACK + 0.6, 1.2);
    store("jar", "jar", -18.2, -3.4, 2.4);
    store("jar", "jar", -29.9, BACK + 0.5, 2.2);
    store("basket", "basket", -26.5, BACK + 0.6, 1.1);
    const lone = (cx, cz, k) => {
      turned(o.gold, cx, 0.02, cz, k, [[0.1, 0], [0.33, 0.22], [0.36, 0.42], [0.375, 0.46]], BRONZE, 16);
      turned(o.cloth, cx, 0.48 * k, cz, k, [[0.37, 0], [0, 0.02]], CREAM, 16);
      post(cx, cz, 0.38 * k, FL - 0.1, FL + 0.5 * k);
    };
    lone(-18.4, -8.1, 1.1);
    lone(-18.4, -9.1, 0.85);
  }

  {
    const o = kits.books, shelves = (x0, x1, z, f) => {
      const w = x1 - x0, x = (x0 + x1) / 2;
      for (const y of [0.12, 0.72, 1.32, 1.92, 2.52]) wood(o, x, y, z, w, 0.06, 0.5, TEAK);
      for (const u of [x0, x, x1]) wood(o, u, 1.3, z, 0.08, 2.6, 0.54, POST);
      wood(o, x, 1.3, z - f * 0.25, w, 2.6, 0.03, DARK);
      frieze(o, x0, z + f * 0.27, x1, z + f * 0.27, 2.55, 3, [1.5, 1.1, 0.6]);
      for (let k = 0; k < 4; k++) for (let u = x0 + 0.3; u < x1 - 0.2; u += 0.42) {
        if (abs(u - x) < 0.2 || r() < 0.12) continue;
        let y = 0.15 + k * 0.6;
        const n = 1 + floor(r() * 4);
        for (let i = 0; i < n; i++) {
          const h = 0.06 + r() * 0.06, c = r();
          if (c < 0.3) box(o.cloth, u, FL + y + h / 2, z + f * 0.02, 0.3, h, 0.38, [YEL, RED, INDIGO, CREAM][floor(r() * 4)], (r() - 0.5) * 0.2);
          else {
            wrap(o, u, y + h / 2, z + f * 0.02, 0.29, h, 0.38, "cover", (r() - 0.5) * 0.2, [0.7 + r() * 0.8, 0.8 + r() * 0.4, 0.9]);
            box(o.cloth, u, FL + y + h / 2, z + f * 0.04, 0.27, h * 0.7, 0.37, CREAM);
          }
          y += h + 0.004;
        }
      }
      block(x, z, w + 0.1, 0.56, 3);
    };
    shelves(17.95, 21.2, MID - 0.36, -1);
    shelves(21.7, 24.95, MID - 0.36, -1);
    sheet(o, 21.4, 0.012, -7.6, 6.4, 6.6, "mat", 0);
    sheet(o, 21.45, 0.022, -5.8, 1.7, 7.4, "red", PI / 2);
    const stand = (x, z, ry, y = 0) => {
      const c = cos(ry), s = sin(ry);
      for (const e of [-1, 1]) {
        box(o.wood, x + c * e * 0.13, FL + y + 0.2, z - s * e * 0.13, 0.5, 0.035, 0.5, [0.95, 0.6, 0.4], ry, 0, e * 0.85);
        quad(o, [[e > 0 ? 0 : -0.31, 0.25], [e > 0 ? 0.31 : 0, 0.25], [e > 0 ? 0.31 : 0, -0.25], [e > 0 ? 0 : -0.31, -0.25]].map(([a, b]) => [x + c * a + s * b, FL + y + 0.3 + abs(a) * 0.42, z - s * a + c * b]), "sheet");
      }
    };
    table(o, 20.35, -9.25, 1.5, 0.62, 0.36);
    sheet(o, 20.3, 0.37, -9.25, 0.72, 0.5, "pages", PI);
    sheet(o, 20.9, 0.37, -9.2, 0.3, 0.4, "sheet", 1.8);
    for (const [x, k] of [[19.75, 0.4], [19.9, 0.3]]) turned(o.gold, x, 0.36, -9.1, k, CUP);
    for (let i = 0; i < 3; i++) lying(o.wood, 19.8, 0.4, -9.3 + i * 0.04, [[0.004, -0.12], [0.007, 0.12]], [1.4, 1.1, 0.7], { ry: i * 0.3, segs: 5 });
    const px = 23.6, pz = -9.6;
    dais(o, px, pz, 1.7, 1.4, 0.3);
    block(px, pz, 1.7, 1.4, 0.3);
    cushion(o, px, 0.36, pz, 1.3, 0.14, 1, YEL);
    for (const e of [-1, 1]) wood(o, px + e * 0.2, 0.68, pz, 0.62, 0.04, 0.8, [0.95, 0.6, 0.4], 0, 0, e * 0.55);
    for (const e of [-1, 1]) {
      const [x0, x1] = e > 0 ? [0, 1] : [-1, 0], tilt = (a) => FL + 0.8 + abs(a) * 0.26;
      face(o.art, [[x0, 0.4], [x1, 0.4], [x1, -0.4], [x0, -0.4]].map(([a, b]) => [px + a * 0.52, tilt(a), pz + b]), [[x0 / 2 + 0.5, 0], [x1 / 2 + 0.5, 0], [x1 / 2 + 0.5, 1], [x0 / 2 + 0.5, 1]].map((v) => cell("pages", ...v)), ONE);
    }
    stand(18.7, -10.4, 1.1);
    post(18.7, -10.4, 0.3, FL - 0.1, FL + 0.5);
    chest("books", 18.2, -8.1, 0.95, PI / 2);
    for (let i = 0; i < 4; i++) wrap(o, 18.2, 0.68 + i * 0.09, -8.1, 0.3, 0.08, 0.4, "cover", i * 0.5);
    chest("books", 24.75, -11.4, 0.9, 0);
    store("basket", "basket", 22.2, -11.4, 1);
    for (let i = 0; i < 6; i++) lying(o.cloth, 22.2 + cos(i) * 0.1, 0.35, -11.4 + sin(i) * 0.1, [[0, -0.32], [0.03, -0.32], [0.03, 0.32], [0, 0.32]], i % 2 ? CREAM : [0.5, 0.38, 0.2], { rz: 0.2 * cos(i), rx: 0.2 * sin(i), segs: 7 });
    for (let i = 0; i < 3; i++) cushion(o, 19.6 + i * 1.5, 0.12, -7.6 + (i % 2) * 0.1, 0.62, 0.2, 0.6, [RED, INDIGO, YEL][i]);
    hang(o, [END + 0.3, BACK + 0.35], [WALL - 0.3, BACK + 0.35], 5, 1, 0.6, [0.12, 0.25, 0.14], 22);
  }

  {
    const o = kits.gold, x = 32, z = -5.8;
    sheet(o, 28.6, 0.012, z, 1.8, 5.6, "red", PI / 2);
    dais(o, x, z, 1.8, 3.4, 0.5);
    block(x, z, 1.8, 3.4, 0.5);
    dais(o, x + 0.35, z, 1.1, 2.6, 0.8);
    quad(o, [[32.88, FL + 0.8, z + 1.7], [32.88, FL + 0.8, z - 1.7], [32.88, FL + 3.9, z - 1.7], [32.88, FL + 3.9, z + 1.7]], "yellow");
    for (const s of [-1, 1]) {
      const cz = z + s * 2.1;
      box(o.gold, 32.4, FL + 1.7, cz, 0.05, 3.4, 0.05, ONE);
      for (const [y, a] of [[3.1, 0.85], [3.5, 0.6], [3.85, 0.36]]) {
        o.cloth.add(new THREE.ConeGeometry(a, 0.38, 14, 1, true), mat4([32.4, FL + y, cz]), { tint: YEL });
        o.cloth.add(new THREE.CylinderGeometry(a, a * 1.02, 0.14, 14, 1, true), mat4([32.4, FL + y - 0.25, cz]), { tint: RED });
      }
      turned(o.gold, 32.4, 4, cz, 0.4, BUD, ONE, 8);
      post(32.4, cz, 0.1, FL, FL + 3);
    }
    cushion(o, x + 0.35, 0.9, z, 0.7, 0.2, 1.1, YEL);
    for (const s of [-1, 1]) wood(o, x + 0.35, 1.1, z + s * 0.3, 0.12, 0.3, 0.05, [0.6, 0.3, 0.2]);
    lying(o.gold, x + 0.35, 1.28, z, [[0.012, -0.62], [0.03, -0.6], [0.03, 0.34], [0.07, 0.36], [0.07, 0.4], [0.022, 0.42], [0.022, 0.6], [0.05, 0.64], [0, 0.7]], ONE, { rz: 0, rx: PI / 2, segs: 8 });
    keris(o, x + 0.1, 1.06, z, true);
    turned(o.gold, x + 0.2, 0.8, z - 0.95, 1.05, [[0, 0], [0.22, 0], [0.24, 0.05], [0.16, 0.1], [0.3, 0.22], [0.31, 0.36], [0.26, 0.38], [0, 0.32]], ONE, 8);
    for (let i = 0; i < 4; i++) turned(o.gold, x + 0.2 + cos(i * PI / 2 + 0.8) * 0.15, 1.16, z - 0.95 + sin(i * PI / 2 + 0.8) * 0.15, 0.45, [[0.13, 0], [0.13, 0.2], [0.06, 0.3], [0, 0.36]], ONE, 8);
    turned(o.gold, x + 0.2, 0.8, z + 0.95, 0.85, URN, ONE, 18);
    turned(o.gold, x - 0.5, 0.5, z + 1.2, 1, [[0, 0], [0.16, 0], [0.08, 0.1], [0.1, 0.2], [0.2, 0.32], [0.26, 0.34], [0.12, 0.28], [0, 0.2]], ONE, 16);
    turned(o.gold, x - 0.5, 0.5, z - 1.2, 0.95, PLATE, ONE, 18);
    turned(o.cloth, x - 0.5, 0.7, z - 1.2, 1, [[0.2, 0], [0.14, 0.06], [0, 0.08]], RED, 12);
    turned(o.gold, x - 0.5, 0.77, z - 1.2, 0.5, [[0, 0], [0.12, 0], [0.12, 0.08], [0.04, 0.12], [0.05, 0.22], [0, 0.26]], SILVER, 12);

    const cx = 28.4, cz = -10.95;
    wood(o, cx, 0.28, cz, 1.7, 0.56, 0.9, [0.9, 0.5, 0.34]);
    wood(o, cx, 0.86, cz - 0.52, 1.7, 0.75, 0.08, [0.9, 0.5, 0.34], 0, -0.28);
    for (const u of [-0.82, -0.3, 0.3, 0.82]) {
      gilt(o, cx + u, 0.28, cz, 0.06, 0.58, 0.93);
      gilt(o, cx + u, 0.86, cz - 0.52, 0.06, 0.77, 0.1, ONE, 0, -0.28);
    }
    block(cx, cz, 1.7, 1, 0.7);
    const heap = new THREE.SphereGeometry(1, 26, 10, 0, 2 * PI, 0, PI / 2), P = heap.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * (0.85 + 0.3 * r()));
    heap.computeVertexNormals();
    o.gold.add(heap, mat4([cx, FL + 0.5, cz], 0, [0.8, 0.3, 0.42]), { tint: ONE });
    const coin = (px, py, pz, a = 0, b = 0) => o.gold.add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 9), mat4([px, FL + py, pz], 0, 1, a, b), { tint: [1, 0.9 + r() * 0.4, 0.9] });
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.3, d = r() ** 0.5;
      coin(cx + cos(a) * d * 0.76, 0.52 + 0.3 * (1 - d * d) ** 0.5, cz + sin(a) * d * 0.38, r() - 0.5, r() - 0.5);
    }
    for (let i = 0; i < 45; i++) coin(cx + (r() - 0.5) * 2, 0.006, cz + 0.55 + r() ** 2 * 0.9);
    const TAMP = [[0, 0], [0.13, 0], [0.09, 0.09], [0, 0.09]];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 4 - k; j++) turned(o.gold, 26.1 + (i + k / 2) * 0.24, k * 0.092, -11.5 + (j + k / 2) * 0.24, 1, TAMP, [0.4, 0.8, 6], 4);
    block(26.45, -11.15, 0.95, 0.95, 0.4);
    for (const [px, pz, k, ry, y] of [[30.6, -11.35, 1.15, 0, 0], [32.1, -11.35, 1.15, 0, 0], [31.3, -11.35, 1, 0.1, 0.76], [32.4, -9.9, 1.1, -PI / 2, 0], [26.7, -3.3, 1.15, PI, 0], [28.1, -3.3, 1.15, PI, 0], [27.4, -3.3, 1, PI + 0.08, 0.76]]) chest("gold", px, pz, k, ry, y);
    const rack = 30.7, rz = -3.2;
    for (const s of [-1, 1]) wood(o, rack + s * 0.95, 1, rz, 0.08, 2, 0.4, POST);
    for (let k = 0; k < 5; k++) {
      wood(o, rack, 0.25 + k * 0.42, rz, 1.9, 0.04, 0.4, TEAK);
      for (let i = 0; i < 3; i++) o.art.add(mapped(new THREE.CylinderGeometry(0.075, 0.075, 1.6, 10, 1), ["red", "indigo", "green", "yellow"][(k * 3 + i * 2 + (k > 2)) % 4]), mat4([rack, FL + 0.35 + k * 0.42 + (i === 1 ? 0.03 : 0), rz + (i - 1) * 0.13], 0, 1, 0, PI / 2), { tint: ONE });
    }
    block(rack, rz, 2, 0.45, 2.1);
    for (const [px, k] of [[26.7, "tekat"], [28.1, "green"], [30.7, "red"]]) quad(o, [[px + 0.55, FL + (px > 30 ? 2.5 : 1.6), MID - 0.13], [px - 0.55, FL + (px > 30 ? 2.5 : 1.6), MID - 0.13], [px - 0.55, FL + 3.9, MID - 0.13], [px + 0.55, FL + 3.9, MID - 0.13]], k);
    for (let i = 0; i < 6; i++) spear(o, 25.75, -11.2 + 1.2 + i * 0.22, 2.9 - (i % 2) * 0.12);
    wood(o, 25.72, 1.2, -9.45, 0.12, 0.1, 1.5, HW);
    block(25.75, -9.45, 0.3, 1.5, 3);
    for (const [px, pz, k] of [[32.6, -8.7, 2.6], [32.6, -3.4, 2.7], [29.4, -11.5, 2.3]]) store("vase", "vase", px, pz, k);
  }

  const shut = (cx, cz, cross, k) => {
    const y = 2.1, w = cross ? 2.75 : 2.62;
    if (k) {
      for (let i = 0; i < 6; i++) wood(W, cross ? cx : cx + (i - 2.5) * w / 6, y, cross ? cz + (i - 2.5) * w / 6 : cz, cross ? 0.06 : w / 6 - 0.01, 2.1, cross ? w / 6 - 0.01 : 0.06, tone(0.5, 0.75));
      for (const h of [1.45, 2.75]) gilt(W, cx, h, cz, cross ? 0.09 : w, 0.07, cross ? w : 0.09, [0.4, 0.42, 0.8]);
      return;
    }
    for (let i = 0; i < 26; i++) box(W.cloth, cx, FL + 1.08 + i * 0.08, cz, cross ? 0.02 : w, 0.07, cross ? w : 0.02, (i % 6 ? CREAM : RED).map((c) => c * (0.6 + r() * 0.35)));
    lying(W.cloth, cx, 3.2, cz, [[0, -w / 2], [0.07, -w / 2], [0.07, w / 2], [0, w / 2]], CREAM, cross ? { rz: 0, rx: PI / 2 } : {});
  };
  for (const i of [5, 6, 7, 8]) shut(i * BAY, FRONT - 0.19, false, 0);
  for (const i of [2, 3, 4]) shut(HALF - 0.19, BACK + (FRONT - BACK) * (i + 0.5) / 5, true, 0);
  for (const i of [7, 8]) shut(i * BAY, BACK + 0.19, false, 1);
  for (const i of [0, 1]) shut(HALF - 0.19, BACK + (FRONT - BACK) * (i + 0.5) / 5, true, 1);

  {
    const o = kits.sit, x = 21.45, z = 5.9;
    sheet(o, x, 0.012, 2.9, 7.2, 10.6, "mat");
    sheet(o, x, 0.022, 0.8, 1.8, 7, "yellow", PI / 2);
    dais(o, x, 6.6, 4.6, 2.6, 0.3);
    block(x, 6.6, 4.6, 2.6, 0.3);
    sheet(o, x, 0.315, 6.6, 4.2, 2.3, "red");
    cushion(o, x, 0.42, 6.9, 1.1, 0.2, 0.95, YEL);
    cushion(o, x, 0.72, 7.5, 1.3, 0.6, 0.3, YEL);
    for (const s of [-1, 1]) {
      cushion(o, x + s * 0.85, 0.5, 6.9, 0.32, 0.32, 1, RED);
      turned(o.gold, x + s * 1.8, 0.3, 7.4, 1, URN, ONE, 18);
    }
    turned(o.gold, x + 1.4, 0.3, 6.2, 0.9, PLATE);
    turned(o.gold, x - 1.4, 0.3, 6.2, 0.9, CUP);
    table(o, 23.6, 3.1, 0.92, 0.92, 0.38);
    sheet(o, 23.6, 0.39, 3.1, 0.76, 0.76, "chess");
    const PAWN = [[0.028, 0], [0.028, 0.012], [0.014, 0.025], [0.012, 0.05], [0.02, 0.065], [0, 0.085]], KING = [[0.034, 0], [0.034, 0.015], [0.016, 0.035], [0.016, 0.09], [0.03, 0.11], [0.012, 0.13], [0, 0.15]], sq = 0.76 * 29 / 256;
    for (const [a, b, big, side] of [[0, 0, 1, 0], [2, 0, 1, 0], [4, 0, 1, 0], [7, 0, 1, 0], [0, 1, 0, 0], [1, 1, 0, 0], [3, 3, 0, 0], [5, 1, 0, 0], [6, 2, 0, 0], [5, 2, 1, 0], [1, 7, 1, 1], [3, 7, 1, 1], [6, 7, 1, 1], [0, 6, 0, 1], [2, 5, 0, 1], [4, 4, 0, 1], [5, 6, 0, 1], [7, 6, 0, 1], [2, 4, 1, 1]]) turned(o.wood, 23.6 + (a - 3.5) * sq, 0.392, 3.1 + (b - 3.5) * sq, 1, big ? KING : PAWN, side ? [2, 1.5, 0.95] : [0.32, 0.13, 0.08], 8);
    for (const s of [-1, 1]) cushion(o, 23.6, 0.12, 3.1 + s * 0.95, 0.66, 0.2, 0.62, s > 0 ? YEL : RED);
    const bx = 19, bz = 3.6;
    wood(o, bx, 1.25, bz, 0.07, 2.5, 0.07, POST);
    wood(o, bx, 0.05, bz, 0.7, 0.1, 0.7, POST);
    wood(o, bx + 0.3, 2.45, bz, 0.7, 0.06, 0.06, POST);
    for (let i = 0; i < 14; i++) {
      const a = i * PI / 7;
      box(o.wood, bx + 0.6 + cos(a) * 0.2, FL + 1.9, bz + sin(a) * 0.2, 0.012, 0.46, 0.012, [1.4, 1, 0.6]);
    }
    turned(o.wood, bx + 0.6, 1.62, bz, 1, [[0, 0], [0.22, 0], [0.22, 0.05], [0, 0.05]], [1.2, 0.8, 0.5]);
    turned(o.wood, bx + 0.6, 2.1, bz, 1, [[0.22, 0], [0.2, 0.08], [0.1, 0.2], [0, 0.26]], [1.2, 0.8, 0.5]);
    cushion(o, bx + 0.6, 1.84, bz, 0.08, 0.09, 0.15, [0.4, 0.34, 0.26]);
    post(bx, bz, 0.12, FL - 0.1, FL + 2.5);
    chest("sit", 19.4, MID + 0.5, 1.2);
    for (let i = 0; i < 3; i++) wrap(o, 19.4, 0.82 + i * 0.09, MID + 0.5, 0.75, 0.085, 0.42, ["green", "red", "indigo"][i]);
    store("vase", "vase", 24.7, MID + 0.6, 2.6);
    store("vase", "vase", 18.2, 7.9, 2.4);
    for (const [cx, k] of [[23.2, "tekat"], [21.3, "tekat"]]) quad(o, [[cx - 0.7, FL + 1, MID + 0.13], [cx + 0.7, FL + 1, MID + 0.13], [cx + 0.7, FL + 3.05, MID + 0.13], [cx - 0.7, FL + 3.05, MID + 0.13]], k);
    hang(o, [END + 0.3, FRONT - 0.4], [WALL - 0.3, FRONT - 0.4], 5.1, 1.5, 0.95, YEL, 26);
  }

  {
    const o = kits.bed, x = 31, z = 0.8;
    sheet(o, 29.2, 0.012, 2.9, 7.2, 10.8, "mat");
    sheet(o, 27.4, 0.022, z, 1.8, 3.6, "red", PI / 2);
    dais(o, x, z, 3.7, 4.2, 0.24);
    dais(o, x + 0.2, z, 3, 3.4, 0.5);
    block(x, z, 3.7, 4.2, 0.24);
    block(x + 0.2, z, 3, 3.4, 0.62);
    [[2.8, 3.1, RED], [2.6, 2.9, YEL], [2.4, 2.7, RED]].forEach(([w, d, c], i) => cushion(o, x + 0.2, 0.57 + i * 0.13, z, w, 0.18, d, c));
    sheet(o, x - 0.1, 0.945, z, 2.2, 1.6, "yellow", PI / 2);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) cushion(o, x + 1.15, 1.05 + i * 0.22, z + s * 0.62, 0.5, 0.24, 1.05, i % 2 ? RED : YEL);
    for (const s of [-1, 1]) cushion(o, x + 0.1, 1.04, z + s * 1.15, 1.5, 0.26, 0.28, RED);
    for (const a of [-1.2, 1.6]) for (const s of [-1.6, 1.6]) {
      turned(o.gold, x + a, 0.5, z + s, 1, [[0.09, 0], [0.09, 0.1], [0.045, 0.2], [0.045, 1.2], [0.075, 1.3], [0.04, 1.4], [0.04, 3]], ONE, 8);
      turned(o.gold, x + a, 3.5, z + s, 0.5, BUD, ONE, 8);
      hang(o, [x + a, z + s], [x + a - sign(a) * 0.5, z + s], 3.45, 2.9, 0, YEL, 8);
    }
    for (let i = 0; i < 8; i++) {
      const at = (a, b) => [mix(x - 1.25, x + 1.65, a), FL + 3.45 + 0.55 * sin(a * PI) + 0.06 * sin(b * PI * 4), mix(z - 1.65, z + 1.65, b)];
      for (let k = 0; k < 4; k++) face(o.cloth, [at(i / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4 + 0.25), at((i + 1) / 8, k / 4), at(i / 8, k / 4)], [[0, 0], [1, 0], [1, 1], [0, 1]], YEL);
    }
    hang(o, [x - 1.25, z - 1.65], [x - 1.25, z + 1.65], 3.5, 0.5, 0.2, RED, 20);
    for (const s of [-1, 1]) hang(o, [x - 1.25, z + s * 1.65], [x + 1.65, z + s * 1.65], 3.5, 0.5, 0.2, RED, 16);
    quad(o, [[32.9, FL + 0.9, z + 1.4], [32.9, FL + 0.9, z - 1.4], [32.9, FL + 3.3, z - 1.4], [32.9, FL + 3.3, z + 1.4]], "tekat");
    table(o, 28.4, 6.9, 2, 0.8, 0.5);
    turned(o.gold, 28, 0.5, 6.9, 1.2, [[0, 0], [0.14, 0], [0.12, 0.05], [0.34, 0.2], [0.37, 0.21], [0.3, 0.14], [0, 0.08]], ONE, 20);
    turned(o.gold, 28.8, 0.5, 6.9, 0.8, URN, ONE, 16);
    for (const s of [-1, 1]) wood(o, 32.2, 0.5, 5.6 + s * 0.25, 0.3, 1, 0.05, [0.6, 0.3, 0.2]);
    keris(o, 32.2, 0.98, 5.55, true);
    keris(o, 32.2, 0.72, 5.5, true);
    post(32.2, 5.6, 0.3, FL - 0.1, FL + 1);
    chest("bed", 27.2, MID + 0.55, 1.25);
    chest("bed", 28.8, MID + 0.55, 1.25);
    for (let i = 0; i < 4; i++) wrap(o, 28.8, 0.84 + i * 0.08, MID + 0.55, 0.8, 0.075, 0.44, ["yellow", "red", "green", "indigo"][i]);
    wood(o, 30.7, 1.75, MID + 0.3, 1.8, 0.05, 0.05, POST);
    for (const s of [-1, 1]) wood(o, 30.7 + s * 0.88, 0.88, MID + 0.3, 0.06, 1.76, 0.06, POST);
    for (const [u, k] of [[-0.45, "green"], [0.42, "red"]]) for (const s of [-1, 1]) quad(o, [[30.7 + u - 0.36, FL + 0.6, MID + 0.3 + s * 0.07], [30.7 + u + 0.36, FL + 0.6, MID + 0.3 + s * 0.07], [30.7 + u + 0.36, FL + 1.78, MID + 0.3 + s * 0.03], [30.7 + u - 0.36, FL + 1.78, MID + 0.3 + s * 0.03]], k);
    block(30.7, MID + 0.3, 1.9, 0.25, 1.8);
    store("vase", "vase", 26, 7.8, 2.6);
    store("vase", "vase", 32.5, 7.8, 2.4);
    hang(o, [WALL + 0.3, FRONT - 0.4], [HALF - 0.3, FRONT - 0.4], 5.1, 1.5, 0.95, RED, 26);
    for (const s of [-1, 1]) hang(o, [WALL + 0.14, 0.8 + s * 1.05], [WALL + 0.14, 0.8 + s * 0.62], 2.95, 2.75, 0, RED, 7);
  }

  {
    const o = L, y = LOFT, at = (n, k, x, z, s, ry) => {
      jars.push([n, "loft" + k, mat4([x, FL + y, z], ry ?? x * 2, s)]);
      wallBox(x - 0.28 * s, z, x + 0.28 * s, z, 0.56 * s, FL + y - 0.1, FL + y + 0.55 * s);
    };
    for (const [x, z, s, ry] of [[-19.2, 6.9, 1.1, 0.2], [-20.5, 7.1, 1, 1.3], [-28.6, -6.8, 1.1, 0.5], [-32.2, 6.7, 1.1, 0]]) at("crate", "crate", x, z, s, ry);
    for (const [x, z, s] of [[-21.7, 6.9, 1], [-27.2, -6.9, 1], [-19, -6.8, 1.1]]) at("basket", "basket", x, z, s);
    for (const [x, z, s] of [[-22.8, 7, 2.3], [-23.5, 7.2, 1.9], [-32.3, 5.2, 2.4], [-20.2, -7, 2.4]]) at("jar", "jar", x, z, s * 0.9);
    sheet(o, -25.6, y + 0.012, 4.9, 0.95, 2, "mat", 0.25);
    cushion(o, -25.45, y + 0.09, 5.7, 0.6, 0.16, 0.34, [0.3, 0.2, 0.12]);
    turned(o.gold, -24.6, y, 4.6, 0.7, CUP);
    sheet(o, -24.5, y + 0.012, 5.1, 0.4, 0.3, "sheet", 0.6);
    for (let i = 0; i < 5; i++) lying(o.cloth, -30.5 + i * 0.26, y + 0.12 + (i % 2) * 0.02, 7.1, [[0, -0.9], [0.12, -0.9], [0.12, 0.9], [0, 0.9]], CREAM.map((c) => c * (0.6 + 0.1 * i)));
    wood(o, -22.6, y + 0.9, -7.6, 0.05, 2, 0.05, [0.6, 0.4, 0.3], 0, -0.3);
    for (const [k, a] of [[1.55, 0.6], [1.9, 0.4]]) o.cloth.add(new THREE.ConeGeometry(a, 0.4, 12, 1, true), mat4([-22.6, FL + y + k, -7.6 - (k - 0.9) * 0.3], 0, 1, -0.3), { tint: YEL.map((c) => c * 0.4) });
    chest("loft", -24.2, -7.2, 1.1, 0.1, y, [0.6, 0.38, 0.28]);
    wallBox(-24.8, -7.2, -23.6, -7.2, 0.6, FL + y, FL + y + 0.7);
    for (const x of [-29.25, -25.35, -21.45]) wood(o, x, y + 0.06, 0, 0.2, 0.12, SILL * 2, HW);
  }

  {
    const o = { wood: new GB(), carve: new GB() }, x = -24, w = 1.15, z0 = BACK - 1.4, z1 = -18, n = 18, rise = FL;
    planks(o.wood, -25.35, x - w, FL, FL + 5.3);
    planks(o.wood, x + w, -21.45, FL, FL + 5.3);
    planks(o.wood, x - w, x + w, FL + 2.7, FL + 5.3);
    const shift = o.wood.p;
    for (let i = 2; i < shift.length; i += 3) shift[i] += BACK;
    for (const s of [-1, 1]) wood(o, x + s * w, 1.35, BACK, 0.2, 2.7, 0.34, POST);
    wood(o, x, 2.72, BACK, w * 2 + 0.5, 0.2, 0.36, POST);
    for (const s of [-1, 1]) frieze(o, x - 1.1, BACK + s * 0.09, x + 1.1, BACK + s * 0.09, 3.2, 4.5);
    wood(o, x, -0.09, BACK - 0.7, 3, 0.18, 1.5, DARK);
    for (let i = 0; i < n; i++) wood(o, x, -(i + 1) * rise / n + 0.04, z0 + (i + 0.5) * (z1 - z0) / n, 2.5, 0.08, 0.32, tone(0.7, 1));
    const run = z0 - z1, l = hypot(run, rise), a = -atan2(rise, run);
    for (const s of [-1, 1]) {
      const u = x + s * 1.32;
      wood(o, u, -rise / 2 - 0.12, (z0 + z1) / 2, 0.16, 0.4, l, DARK, 0, a);
      wood(o, u, -rise / 2 + 0.92, (z0 + z1) / 2, 0.1, 0.09, l, POST, 0, a);
      for (const [z, y] of [[BACK - 0.35, 0], [z0, 0], [(z0 + z1) / 2, -rise / 2], [z1 + 0.05, -rise]]) wood(o, u, y + 0.35, z, 0.13, 1.35, 0.13, POST);
      wood(o, u, 0.95, BACK - 0.75, 0.1, 0.09, 1.4, POST);
      for (const z of [BACK - 0.7, z0]) wood(o, u, -1.7, z, 0.18, 3.6, 0.18, POST);
      wallBox(u, BACK, u, z0, 0.14, -1, FL + 1);
      for (let k = 0; k < 6; k++) wallBox(u, mix(z0, z1, k / 6), u, mix(z0, z1, (k + 1) / 6), 0.14, -1, FL * (1 - (k + 0.5) / 6) + 1);
    }
    pad(x - 1.4, x + 1.4, z0, BACK + 0.1, FL);
    pad(x - 1.4, x + 1.4, z1, z0, FL, (_, z) => TOP + FL * (1 - (z0 - z + CZ) / run));
    one(Z.walls.at, o.wood, M.wood);
    one(Z.walls.at, o.carve, M.carve);
  }

  const curtain = [-1, 1].map((s) => {
    const o = { cloth: new GB() }, g = new THREE.Group(), n = 14;
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, at = (t, y) => [0.055 * sin(t * 42), y, -s * t];
      face(o.cloth, [at(p, 0.02), at(q, 0.02), at(q, 2.95), at(p, 2.95)], [[0, 0], [1, 0], [1, 2], [0, 2]], YEL.map((c) => c * (0.7 + 0.35 * abs(sin(i * 1.7)))));
      face(o.cloth, [at(p, 0.1), at(q, 0.1), at(q, 0.32), at(p, 0.32)].map(([a, b, c]) => [a - 0.012, b, c]), Array(4).fill([0, 0]), RED);
    }
    see.push(one(g, o.cloth, M.cloth));
    g.position.set(END - 0.14, FL, 0.8 + s * 1.05);
    Z.walls.at.add(g);
    return g;
  });

  for (const [n, o] of Object.entries(kits)) for (const [k, gb] of Object.entries(o)) if (gb.p.length) {
    const m = one(Z[n].at, gb, mats[k]);
    if (n !== "walls" || k !== "wood") see.push(m);
  }
  for (const [n, list] of Object.entries(chests)) see.push(many(Z[n].at, chestW, M.hall, list), many(Z[n].at, chestG, bright, list));
  const heaps = {}, home = ([, , m]) => {
    const [x, y, z] = m.elements.slice(12);
    return y > FL + LOFT - 0.1 ? "loft" : Object.keys(ROOMS).find((n) => x > ROOMS[n][0] && x < ROOMS[n][1] && z > ROOMS[n][2] && z < ROOMS[n][3]);
  };
  for (const j of jars) ((heaps[j[0]] ??= {})[home(j)] ??= []).push(j[2]);
  for (const [name, by] of Object.entries(heaps)) for (const [n, list] of Object.entries(by)) {
    const from = S.kit.goods[name][0];
    see.push(many(Z[n].at, from.geo, from.mat, list));
  }

  const people = await Promise.all(PEOPLE.map(async ({ room, who, at: [x, z], turn, pose, skin: s, cloth, guard, name, lines }) => {
    const m = await loadHero(renderer, { dir: `people/${who}/`, ...who === "dara" ? { skin: "people/skin_f", bumps: 0.25 } : {} });
    if (cloth) m.mats.cloth.color.setRGB(...cloth);
    if (guard) {
      m.mats.cloth.map = picture("people/guard/cloth_color.webp", false);
      m.mats.cloth.map.colorSpace = THREE.SRGBColorSpace;
    }
    if (s) m.mats.skin.color.multiply(new THREE.Color(...s));
    const p = { x: CX + x, y: TOP + FL + (room === "nobat" ? 0.18 : pose ? 0.02 : 0), z: CZ + z };
    m.group.position.set(p.x, p.y, p.z);
    m.group.rotation.y = turn;
    const circle = { x: p.x, z: p.z, r: pose ? 0.36 : 0.24, y0: p.y, y1: p.y + (pose ? 1 : 1.6), person: true };
    world.circles.push(circle);
    Z[room].folk.add(m.group);
    see.push(...m.see);
    const guest = { who: "court", crew: false, m, ...p, circle, home: { x: p.x, z: p.z }, flinch: 0, dodge: 0, point: 0, away: new V3(0, 0, 1), step: null, flinchUntil: 0, dodgeUntil: 0, lookFrom: 0, lookUntil: 0, a: turn, look: 0, dy: 0, dp: 0, n: 0, tall: pose ? 0.8 : 1.5, name: say(name), lines: lines.map(say) };
    if (!pose) return Object.assign(guest, { body: reacting(m.group, m.bone) });
    const set = devout(m.group, m.bone);
    Object.defineProperty(guest, "step", { get: () => null, set() {} });
    return Object.assign(guest, { body: { reset() {}, pose() {} }, m: { ...m, move: (_, dt) => set(still(pose), dt || 1, 99) } });
  }));
  folk.list.push(...people);
  const bodies = people.flatMap((p) => p.m.meshes);
  S.hideInDeck.push(...bodies);
  S.hideInWater.push(...bodies);

  const ahead = new V3();
  const seen = (cam) => {
    const x = cam.position.x - CX, z = cam.position.z - CZ, y = cam.position.y - TOP - FL, found = new Set();
    const here = y > LOFT - 0.2 && x < -END && x > -HALF && abs(z) < 9 ? "loft" : Object.keys(ROOMS).find((n) => x >= ROOMS[n][0] && x <= ROOMS[n][1] && z >= ROOMS[n][2] && z <= ROOMS[n][3]) ?? "out";
    cam.getWorldDirection(ahead);
    const flat = hypot(ahead.x, ahead.z) || 1e-3, fx = ahead.x / flat, fz = ahead.z / flat, hv = cam.fov * PI / 360, wide = tan(hv) * cam.aspect * cos(hv) / max(0.03, cos(min(1.55, atan2(abs(ahead.y), flat) + hv))) * 1.06;
    const look = (cell, lo, hi, from) => {
      found.add(cell);
      if (cell === "out" && from) return;
      for (const v of VIEWS) {
        if (v === from || v[0] !== cell && v[1] !== cell) continue;
        const to = v[0] === cell ? v[1] : v[0];
        if (to === "sit" && cell === "hall" || to === "hall" && cell === "sit") if (open < 0.02) continue;
        let [, , ax, az, bx, bz] = v;
        const flatX = ax === bx;
        if (cell === "out" && (flatX ? x > ax : az > 0 ? z < az : z > az)) continue;
        if (flatX) az -= 0.15, bz += 0.15;
        else ax -= 0.15, bx += 0.15;
        const near = hypot(max(ax - x, 0, x - bx), max(az - z, 0, z - bz)) < 0.7;
        let p = [(ax - x) * -fz + (az - z) * fx, (ax - x) * fx + (az - z) * fz], q = [(bx - x) * -fz + (bz - z) * fx, (bx - x) * fx + (bz - z) * fz], a = lo, b = hi;
        if (!near) {
          if (p[1] < 0.05 && q[1] < 0.05) continue;
          if (p[1] < 0.05) p = [mix(p[0], q[0], (0.05 - p[1]) / (q[1] - p[1])), 0.05];
          if (q[1] < 0.05) q = [mix(q[0], p[0], (0.05 - q[1]) / (p[1] - q[1])), 0.05];
          const s = p[0] / p[1], t = q[0] / q[1];
          a = max(lo, min(s, t));
          b = min(hi, max(s, t));
          if (a >= b) continue;
        }
        look(to, a, b, v);
      }
    };
    look(here, -wide, wide, null);
    if (here === "loft") found.add("nobat");
    if (here === "nobat") found.add("loft");
    return found;
  };

  const place = (h) => ({ x: h.x - CX, z: h.z - CZ, y: h.feet - TOP - FL }), into = (n, p, m = 0.15) => p.y > -0.3 && p.y < 4.5 && p.x > ROOMS[n][0] + m && p.x < ROOMS[n][1] - m && p.z > ROOMS[n][2] + m && p.z < ROOMS[n][3] - m;
  const rungs = (hero, isUp) => {
    let t = isUp ? 0 : LONG;
    const pos = new V3(), off = new V3(), edge = new V3(), along = () => {
      let i = 1;
      while (i < RUNGS.length - 1 && t > LENGTHS[i]) i++;
      return pos.lerpVectors(RUNGS[i - 1], RUNGS[i], (t - LENGTHS[i - 1]) / (LENGTHS[i] - LENGTHS[i - 1]));
    };
    off.set(hero.x, hero.feet, hero.z).sub(along());
    hero.rung = true;
    return {
      name: "ladder",
      step(p, input, dt) {
        const pace = hypot(input.dx, input.dz), d = pace && abs(input.dz) > pace * 0.3 ? sign(input.dz) * min(pace, 1.7 * dt) : 0;
        t = min(LONG, max(0, t + d));
        off.multiplyScalar(max(0, 1 - dt * 7));
        p.heading = 0;
        along().add(off);
        Object.assign(p, { x: pos.x, z: pos.z, feet: pos.y });
        if (d && (t === 0 || t === LONG)) {
          along();
          Object.assign(p, { x: pos.x, z: pos.z, feet: pos.y });
          p.feet = p.floor(pos.x, pos.z, pos.y + 0.05);
          p.mode = null;
          p.rung = false;
        }
        return abs(d);
      },
      pose(p) {
        const low = RUNGS[0].y, high = RUNGS.at(-1).y, last = LENGTHS.at(-2), rung = min(high, low + floor((p.feet - low) / 0.6) * 0.6 + 1.8), end = t > last ? (t - last) / (LONG - last) : 0;
        edge.set(p.x, rung, p.z + 0.32);
        p.hero.act("pull", max(read(GRIP, rung - p.feet), 0.64 + 0.36 * end - (end ? 0 : 1)), edge);
      }
    };
  };
  const side = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const swing = (b, a) => {
    b.parent.getWorldQuaternion(qa);
    qb.setFromAxisAngle(side, a);
    b.quaternion.premultiply(qa).premultiply(qb).premultiply(qa.invert());
  };
  const crouch = () => {
    let fresh = true, gait = 0;
    return {
      name: "crouch",
      under: true,
      step(p, input, dt) {
        if (!palace.loft(p) || !fresh && (input.up || input.down)) {
          p.mode = null;
          return 0;
        }
        fresh = false;
        const k = input.run ? 0.35 : 0.5, d = p.advance(dt, input.dx * k, input.dz * k, false, null);
        gait += d * 6;
        return d;
      },
      pose(p) {
        p.hero.act("land", 0.6, null);
        const go = min(1, p.speed) * 0.4, { bone } = p.hero;
        if (go < 0.02) return;
        side.set(cos(p.turned), 0, -sin(p.turned));
        for (const [s, n] of [[1, "l"], [-1, "r"]]) {
          swing(bone["thigh_" + n], s * go * sin(gait));
          bone["thigh_" + n].updateMatrixWorld(true);
          swing(bone["calf_" + n], max(0, s * cos(gait)) * go);
        }
      }
    };
  };
  const onBeam = (h) => palace.loft(h) && h.x - CX > -END + 0.35 && !h.mode?.rung;
  const drop = (hero) => {
    const feet = hero.feet, over = (x, z) => BEAMS.some(([x0, x1, z0, z1]) => x - CX > x0 && x - CX < x1 && z - CZ > z0 && z - CZ < z1);
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const facing = hero.heading + turn * PI / 4, dx = sin(facing), dz = cos(facing), to = (d, y, f = facing) => ({ x: hero.x + dx * d, y, z: hero.z + dz * d, facing: f });
      let d = 0;
      while (d < 0.9 && over(hero.x + dx * d, hero.z + dz * d)) d += 0.02;
      if (d > 0.62 || over(hero.x + dx * (d + 0.6), hero.z + dz * (d + 0.6))) continue;
      const down = to(d + 0.32, 0), y = down.y = hero.floor(down.x, down.z, TOP + FL + 1.5), edge = to(d, feet), grip = to(d + 0.32, feet - 2, facing + PI), end = { ...down, facing: facing + PI };
      const m = (name, from, dest = from, extra) => ({ name, from, to: dest, seconds: MOVES[name].seconds, ...extra });
      if (hero.start(m("fall", to(0, feet), grip, { via: to(d + 0.25, feet + 0.04), edge }), m("catch", grip, grip, { edge }), m("hang", grip, grip, { edge, seconds: 0.6 }), m("fall", grip, end, { seconds: 0.95 }), m("land", end))) {
        hero.mode = null;
        return;
      }
    }
  };
  const coarse = matchMedia("(pointer:coarse)").matches;
  let open = 0, clock = 0, was = {}, told = {}, noise = 0, heard = 0;
  const hail = (who, line, wait = 14) => {
    if (clock < (told[line] ?? 0)) return;
    told[line] = clock + wait;
    folk.hail(say(who), say(line), 3.4);
  };
  const KADIR = "Tun Kadir, keeper of the hall";
  return {
    court: Z.hall.folk,
    enter(hero, input) {
      if (hero.rung) hero.rung = false;
      const p = place(hero), pace = hypot(input.dx, input.dz);
      if (abs(p.x - HX) < 0.5 && pace) {
        const go = input.dz / pace;
        if (go > 0.6 && abs(p.y) < 0.35 && p.z > -5.6 && p.z < -4.9 || go > 0.6 && abs(p.y) < 0.35 && abs(p.z + 5.45) < 0.2) return rungs(hero, true);
        if (go < -0.6 && abs(p.y - LOFT) < 0.35 && p.z < -3.3 && p.z > -4) return rungs(hero, false);
      }
      return input.down && palace.loft(hero) ? crouch() : null;
    },
    update(hero, cam, dt, near) {
      who = hero;
      clock += dt;
      if (hero.mode?.name !== "ladder") hero.rung = false;
      const p = place(hero), v = place({ x: cam.position.x, z: cam.position.z, feet: cam.position.y }), aloft = palace.loft(hero);
      const parts = p.y < 4.5 && p.y > -0.3 && (hypot(p.x - END, p.z - 0.8) < 1.25 || abs(p.z - 0.8) < 3 && abs(p.x - END) < 4 && (v.x - END) * (p.x - END) < 0);
      open += (+parts - open) * min(1, dt * 6);
      if (open < 0.01) open = 0;
      curtain.forEach((g) => g.scale.z = 1.06 - 0.86 * open);
      if (aloft) {
        const roof = TOP + roofed(v.x, v.z) - 0.3;
        cam.position.y = max(min(cam.position.y, roof), hero.feet + 0.25);
      }
      for (const z of Object.values(Z)) z.at.visible = z.folk.visible = false;
      land.visible = true;
      if (!near) return;
      const on = seen(cam);
      for (const n of [...on, "walls"]) if (Z[n]) Z[n].at.visible = Z[n].folk.visible = true;
      land.visible = on.has("out");
      if (dt <= 0) return;
      const gold = into("gold", p), own = into("sit", p) || into("bed", p, 0);
      if (into("books", p) && p.x > 20.4) hail("Megat, treasury guard", "That’s close enough. The next room is the Sultan’s treasury.");
      if (p.x > 13.6 && p.x < END && abs(p.z - 0.8) < 2.6 && abs(p.y) < 1) hail("Dayang Seri, keeper of the curtain", "Stop there, please. The curtain is closed, and the Sultan’s rooms are behind it.");
      if (gold && !was.gold) trouble(2);
      if (own && !was.own) trouble(2);
      was = { gold, own };
      if (onBeam(hero) && !hero.mode && !hero.action) {
        hero.offer = { text: say(coarse ? "Drop down" : "Drop down. C to crouch"), label: "Drop down", go: () => drop(hero) };
        noise += hero.speed > 3 ? dt : -dt * 0.3;
      } else noise = max(0, noise - dt * 0.5);
      if (hero.mode?.name === "crouch" && onBeam(hero)) hero.offer = { text: say("Drop down"), label: "Drop down", go: () => drop(hero) };
      noise = max(0, noise);
      if (noise > 0.9) {
        noise = 0;
        folk.hail(say(KADIR), say(heard++ % 2 ? "There’s a man up in the beams! Guards!" : "What was that? Rats in the beams again?"), 3.2);
        if (heard % 2 === 0) trouble(1);
      }
    }
  };
}
