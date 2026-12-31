import * as THREE from "three";
import { box, face, lathe, strip } from "./istana.js";
import { FL } from "./floorplan.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { mix } from "./sums.js";
const { max, abs, sin, cos, round, PI } = Math;
export const ONE = [1, 1, 1], IRON = [0.8, 0.95, 1.2], SILVER = [0.6, 1.25, 9], BRONZE = [0.42, 0.42, 0.8], TEAK = [0.8, 0.55, 0.4], INDIGO = [0.05, 0.075, 0.16], CREAM = [0.62, 0.5, 0.32];
export const PLATE = [[0, 0], [0.2, 0], [0.1, 0.06], [0.1, 0.12], [0.34, 0.2], [0.36, 0.24], [0, 0.21]], URN = [[0, 0], [0.13, 0], [0.1, 0.05], [0.24, 0.2], [0.24, 0.34], [0.1, 0.46], [0.08, 0.56], [0.14, 0.62], [0.05, 0.66], [0.03, 0.74], [0, 0.78]], CUP = [[0, 0], [0.1, 0], [0.05, 0.05], [0.06, 0.1], [0.14, 0.2], [0.13, 0.21], [0, 0.12]];

const CELL = { red: [0, 0, 256, 256], indigo: [256, 0, 256, 256], green: [512, 0, 256, 256], yellow: [768, 0, 256, 256], chart: [0, 256, 512, 512], pages: [512, 256, 512, 384], mat: [0, 768, 256, 256], cover: [256, 768, 256, 256], tekat: [512, 640, 256, 384], chess: [768, 640, 256, 256], sheet: [768, 896, 256, 128] };
export function painted() {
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

export function furniture({ kits, drape, pillow, wallBox, post, CARVE, RED }) {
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
  return { jars, chests, chestW, chestG, quad, sheet, wrap, wood, gilt, turned, lying, block, cushion, hang, frieze, table, dais, spear, keris, store, chest, cell, mapped };
}
