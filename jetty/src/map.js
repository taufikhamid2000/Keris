import { mix, ss } from "./sums.js";
export { mix, ss } from "./sums.js";
const { sin, cos, min, max, abs, hypot, floor, sqrt, round } = Math;
export const WATER = -1.45, BED = -4.8, MAP = { x0: -1000, x1: 1000, z0: -1500, z1: 500 }, EAST = { x: 1480, z: -420 };
export const mapped = (x, z, m = 0) => x > MAP.x0 + m && x < (z > EAST.z ? EAST.x : MAP.x1) - m && z > MAP.z0 + m && z < MAP.z1 - m;

const soft = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k / 4;
};

const RIGHT = [[-20, 2.6], [-33, 2.4], [-36, 3.9], [-42, 7.4], [-48, 11], [-54, 13], [-80, 14]];
export const EDGE = { x0: -29.5, x1: 18, z0: -61.5, z1: -14 };
export const PATHS = [[[0, -28], [-1.4, -32], [-4.6, -37], [-6.6, -43], [-7.2, -49], [-10, -53], [-14, -54.5]], [[-3.6, -35.5], [-10, -34], [-17, -32.5], [-20.4, -29]], [[-10, -53], [-10.6, -67]], [[-7.2, -49], [-5.4, -51.5]], [[-6.4, -42], [-3.6, -46]], [[-3, -34.8], [-0.4, -37]], [[-10, -53], [-14.5, -51.4], [-20, -49.6], [-25, -49.2], [-29, -49], [-33, -47.2], [-38, -47]]];

export function trail(x, z) {
  let d = 99;
  for (const line of PATHS) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, e] = line[i], u = c - a, v = e - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    d = min(d, hypot(x - a - u * t, z - b - v * t));
  }
  return d;
}
export function inland(x, z) {
  let i = 1;
  while (i < RIGHT.length - 1 && z < RIGHT[i][0]) i++;
  const [za, xa] = RIGHT[i - 1], [zb, xb] = RIGHT[i], right = xa + (xb - xa) * (z - za) / (zb - za);
  const front = -24.9 - z + 0.5 * sin(x * 0.42) + 0.35 * sin(x * 0.93 + 1) - 1.4 * ss(-3, -9, x) * ss(-26, -14, x);
  return soft(front, (right - x) * 0.9, 3);
}
export function ground(x, z) {
  const d = inland(x, z), beach = max(-5, soft(WATER + d * 0.38, 0.05, 0.5));
  if (d < 0) return beach;
  const bump = 0.09 * sin(x * 0.55 + 1) * cos(z * 0.47) + 0.06 * sin(x * 0.21 - z * 0.33);
  return beach + ss(3.5, 8, d) * (0.12 + bump * (0.35 + 0.65 * ss(0.6, 2.4, trail(x, z)))) + 0.5 * ss(-56, -66, z) + 0.4 * ss(-26, -34, x);
}
export const CX = -10.6, CZ = -142, TOP = 6.8, GATE = 62, FOOT = 81;
export function bluff(wx, wz) {
  const x = wx - CX, z = wz - CZ, t = ss(GATE + 1, FOOT, z), hill = t ? mix(TOP, ground(wx, wz) + 0.03, t) : TOP, side = ss(26, 44, x);
  const rough = (ss(46, 60, abs(x)) + ss(-16, -30, z)) * (1 - ss(-49, -45, x) * (1 - ss(38, 42, x)) * (1 - ss(0, 6, z))) * (x < 0 ? 1 - t : 1);
  return hill - side * 5 * t + rough * (1.2 + sin(x * 0.21 + z * 0.13) * 0.9) + 0.05 * sin(x * 0.7) * sin(z * 0.6);
}

const HOME = [[-86, 18, -61.4, -14], [-82.6, 61.4, -188, -61]];
const past = (x, z, [a, b, c, d]) => {
  const u = max(a - x, x - b), v = max(c - z, z - d);
  return u > 0 && v > 0 ? hypot(u, v) : max(u, v);
};
export const beyond = (x, z) => min(past(x, z, HOME[0]), past(x, z, HOME[1]));
export const outside = (x, z) => min(beyond(x, z), past(x, z, [-40, 36, -24, 48]));

const grid = new Float32Array(256 * 256);
{
  let a = 1511;
  for (let i = 0; i < grid.length; i++) {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    grid[i] = ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}
export function noise(x, z) {
  const i = floor(x), j = floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = i & 255, b = i + 1 & 255, c = (j & 255) * 256, d = (j + 1 & 255) * 256;
  return mix(mix(grid[c + a], grid[c + b], s), mix(grid[d + a], grid[d + b], s), t) * 2 - 1;
}
export const chance = (i, j) => grid[(j * 97 + i * 13 & 255) * 256 + (i * 71 + j * 31 & 255)];

class Line {
  constructor(points, wide, step = 12) {
    const P = points, at = (i) => P[max(0, min(P.length - 1, i))], q = [];
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = max(1, round(hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let k = 0; k < n; k++) {
        const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        q.push(f(0), f(1), mix(b[2] ?? wide, c[2] ?? wide, t));
      }
    }
    const e = P.at(-1);
    q.push(e[0], e[1], e[2] ?? wide);
    this.p = Float64Array.from(q);
    this.n = q.length / 3;
    this.boxes = [];
    for (let i = 0; i < this.n - 1; i += 8) {
      const b = { i, to: min(this.n - 1, i + 8), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
      for (let k = i; k <= b.to; k++) {
        b.x0 = min(b.x0, q[k * 3]);
        b.x1 = max(b.x1, q[k * 3]);
        b.z0 = min(b.z0, q[k * 3 + 1]);
        b.z1 = max(b.z1, q[k * 3 + 1]);
      }
      this.boxes.push(b);
    }
    this.wide = this.at = this.side = 0;
  }
  far(x, z, most = 1e9) {
    let best = most * most;
    const p = this.p;
    for (const b of this.boxes) {
      const u = max(b.x0 - x, 0, x - b.x1), v = max(b.z0 - z, 0, z - b.z1);
      if (u * u + v * v >= best) continue;
      for (let k = b.i; k < b.to; k++) {
        const i = k * 3, ax = p[i], az = p[i + 1], dx = p[i + 3] - ax, dz = p[i + 4] - az, t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), ex = x - ax - dx * t, ez = z - az - dz * t, e = ex * ex + ez * ez;
        if (e >= best) continue;
        best = e;
        this.at = k + t;
        this.wide = mix(p[i + 2], p[i + 5], t);
        this.side = dx * ez - dz * ex;
      }
    }
    return sqrt(best);
  }
  over(x) {
    const p = this.p;
    let a = 0, b = this.n - 1;
    while (b - a > 1) {
      const m = a + b >> 1;
      if (p[m * 3] <= x) a = m;
      else b = m;
    }
    return mix(p[a * 3 + 1], p[b * 3 + 1], min(1, max(0, (x - p[a * 3]) / (p[b * 3] - p[a * 3]))));
  }
  spot(k) {
    const p = this.p, i = min(this.n - 2, max(0, floor(k))), t = k - i;
    return [mix(p[i * 3], p[i * 3 + 3], t), mix(p[i * 3 + 1], p[i * 3 + 4], t), Math.atan2(p[i * 3 + 3] - p[i * 3], p[i * 3 + 4] - p[i * 3 + 1])];
  }
}

export const SHORE = new Line([[-1500, -150], [-1250, -70], [-1060, -38], [-900, -52], [-760, -30], [-620, -4], [-500, 4], [-390, -4], [-290, -14], [-210, -10], [-170, -6], [-132, -10], [-104, -18], [-86, -25], [-40, -25], [0, -25], [8, -46], [13, -60], [19, -72], [36, -75.5], [56, -74.5], [66, -71], [78, -58], [92, -38], [126, -22], [190, -16], [290, -26], [400, -30], [520, -42], [660, -72], [800, -118], [940, -140], [1080, -176], [1280, -150], [1500, -220]], 0, 14);
export const RIVER = new Line([[-132, 60, 30], [-132, -10, 21], [-129, -60, 17], [-134, -112, 16], [-150, -170, 15], [-178, -240, 14], [-172, -310, 13], [-128, -366, 12], [-60, -400, 12], [20, -418, 11], [92, -452, 10], [146, -520, 9], [168, -600, 8.5], [158, -690, 8], [184, -780, 7], [240, -860, 6.5], [270, -950, 6], [262, -1060, 5.5], [300, -1180, 5], [328, -1300, 4.5], [340, -1700, 4]], 10, 12);
export const ISLES = [[-560, 262, 62], [150, 214, 44], [610, 200, 52]];
const hill = (r) => 1 - ss(0, 1, r);
export const HILL = { x: 446, z: -654, r: 182, h: 46 };
const winding = (x, z, steep) => {
  const out = [[x, z]], { r, h } = HILL;
  let d = hypot(x - HILL.x, z - HILL.z), a = Math.atan2(z - HILL.z, x - HILL.x);
  while (d > 14) {
    const slope = max(1e-3, (hill((d - 2) / r) - hill((d + 2) / r)) * h / 4), up = min(0.94, steep / slope);
    d -= 12 * up;
    a += 12 * sqrt(1 - up * up) / d;
    out.push([HILL.x + cos(a) * d, HILL.z + sin(a) * d]);
  }
  return out;
};
export const ROADS = [
  { name: "beach", wide: 1.3, p: [[-20.4, -29], [-31, -27.2], [-58, -27.2], [-82, -28.4], [-100, -42], [-107, -76], [-111, -112]] },
  { name: "palace", wide: 1.9, p: [[-10.6, -67], [-14, -73], [-34, -75.6], [-60, -78], [-86, -92], [-111, -112]] },
  { name: "upeh", wide: 2.9, p: [[-157, -112], [-200, -110], [-260, -100], [-330, -92], [-400, -90], [-470, -96], [-540, -112], [-640, -140], [-760, -150], [-900, -190]] },
  { name: "quay", wide: 2.2, p: [[-182, -111], [-184, -78], [-200, -46], [-260, -40], [-330, -36], [-400, -30], [-460, -34], [-512, -58], [-540, -112]] },
  { name: "lane", wide: 1.6, p: [[-250, -101], [-252, -70], [-256, -40]] },
  { name: "lane", wide: 1.6, p: [[-330, -92], [-331, -64], [-330, -36]] },
  { name: "lane", wide: 1.6, p: [[-405, -90], [-408, -60], [-400, -30]] },
  { name: "back", wide: 1.6, p: [[-200, -110], [-206, -146], [-262, -152], [-330, -146], [-400, -146], [-470, -96]] },
  { name: "north", wide: 1.8, p: [[-60, -78], [-57.4, -88], [-57, -140], [-57, -186], [-60, -216], [-63, -262], [-72, -330], [-78, -372], [-80, -412], [-74, -470], [-40, -540], [-24, -640], [-30, -740], [-56, -850], [-70, -930]] },
  { name: "bunga", wide: 1.5, p: [[-111, -112], [-116, -170], [-138, -240], [-130, -300], [-98, -340], [-78, -372]] },
  { name: "east", wide: 1.9, p: [[-10.6, -67], [2, -73], [24, -76.5], [48, -84], [72, -98], [96, -122], [140, -164], [206, -236], [290, -330], [346, -412], [368, -470], [370, -506]] },
  { name: "climb", wide: 1.4, p: winding(370, -506, 0.17) },
  { name: "shore", wide: 1.7, p: [[96, -122], [112, -80], [146, -52], [210, -44], [290, -52], [370, -56], [460, -62], [560, -78], [690, -110], [820, -156], [930, -190]] },
  { name: "fields", wide: 1.5, p: [[370, -506], [330, -503], [270, -498], [200, -488], [146, -506], [100, -500], [40, -500], [-20, -496], [-74, -470]] },
  { name: "deep", wide: 1.3, p: [[-24, -640], [30, -700], [100, -742], [146, -790], [200, -866], [230, -950]] },
  { name: "west", wide: 1.4, p: [[-540, -112], [-560, -200], [-520, -300], [-440, -380], [-330, -430], [-220, -430], [-150, -420], [-80, -412]] },
  { name: "hilir", wide: 1.5, p: [[238, -46], [246, -80], [300, -97], [372, -101], [444, -108], [516, -112], [552, -78]] },
  { name: "lorong", wide: 1.3, p: [[306, -53], [312, -98]] },
  { name: "lorong", wide: 1.3, p: [[410, -38], [410, -59], [402, -104]] },
  { name: "lorong", wide: 1.3, p: [[486, -66], [478, -110]] },
  { name: "muar", wide: 1.5, p: [[1238, -188], [1290, -191], [1346, -195]] },
  { name: "landing", wide: 1.5, p: [[1290, -160], [1290, -191]] }
].map((r) => Object.assign(r, { line: new Line(r.p, r.wide, 9) }));

export const AISLES = [{ name: "aisle", line: new Line([[-203, -78.4], [-222, -78], [-246, -78.6]], 0, 5) }, { name: "front", line: new Line([[-203, -93.6], [-224, -93.2], [-246, -92.6]], 0, 5) }];
export const FORD = [168, -498, 124, -503], FIELDS = { x0: -30, x1: 356, z0: -735, z1: -512 };
export const HILLS = [[HILL.x, HILL.z, HILL.r, HILL.h], [690, -420, 190, 34], [-420, -560, 210, 30], [-700, -380, 170, 24], [700, -760, 220, 40], [-230, -700, 170, 20]];
const CAMP = [-62, -900], FLAT = [[-330, -88, 200, 78, 0.75, 40], [-128, -300, 52, 56, 0.9, 40], [380, -58, 150, 34, 0.55, 26], [372, -492, 20, 17, 2.1, 22], [-62, -900, 34, 30, 7, 26], [1290, -192, 58, 24, 1.7, 30]];
export const PLACES = [
  { name: "Melaka River", x: -134, z: -180, r: 40 },
  { name: "Upeh", x: -330, z: -84, r: 190 },
  { name: "Bunga Raya", x: -128, z: -300, r: 60 },
  { name: "The rice fields", x: 120, z: -610, r: 175 },
  { name: "Bukit Cina", x: 440, z: -640, r: 150 },
  { name: "Hilir", x: 380, z: -56, r: 150 },
  { name: "The jungle", x: -60, z: -900, r: 120 },
  { name: "Muar", x: 1290, z: -170, r: 110 }
];

export const shoreline = (x, z) => {
  let d = SHORE.far(x, z, 420);
  if (z > SHORE.over(x)) {
    d = -d;
    for (const [a, b, r] of ISLES) {
      const e = r + 13 * noise(x * 0.027, z * 0.027 + a) - hypot((x - a) * 0.86, z - b);
      if (e > d) d = e;
    }
  }
  return d + (noise(x * 0.043 + 3.1, z * 0.043) * 3.2 + noise(x * 0.17, z * 0.17 + 5) * 0.8) * ss(4, 40, beyond(x, z));
};
export const bank = (x, z) => {
  const d = RIVER.far(x, z, 260);
  return d >= 260 ? 260 : d - RIVER.wide + noise(x * 0.07, z * 0.07 + 9) * 1.4;
};
export const murk = (x, z) => {
  const d = RIVER.far(x, z, 110);
  if (d >= 110) return 0;
  const open = ss(-64, 120, z), w = RIVER.wide * (1 + 0.7 * open);
  return (1 - ss(w + 2, w + 9 + 40 * open, d)) * (1 - open);
};
export const road = (x, z, most = 40) => {
  let d = most;
  for (const { line } of ROADS) {
    const e = line.far(x, z, d + line.p[2]) - line.p[2];
    if (e < d) d = e;
  }
  return d;
};

export const village = (x, z) => {
  let v = 0;
  for (const [a, b, u, w] of FLAT) v = max(v, 1 - ss(0, 42, pad(x - a, z - b, u, w)));
  return v;
};
export function jungle(x, z) {
  const n = noise(x * 0.009, z * 0.009) * 48 + noise(x * 0.031, z * 0.031) * 18;
  let j = max(ss(-792, -858, z + n), ss(806, 872, abs(x) + n) * ss(-170, -250, z + n * 0.5));
  for (let i = 1; i < HILLS.length; i++) {
    const [a, b, s] = HILLS[i];
    j = max(j, 1 - ss(0.6, 0.86, hypot(x - a, z - b) / s + n * 0.004));
  }
  return j > 0 ? j * ss(-4, 16, pad(x - CAMP[0], z - CAMP[1], 26, 22)) : 0;
}

const plots = new Map();
export function plotAt(x, z) {
  const { x0, x1, z0, z1 } = FIELDS;
  if (x < x0 || x > x1 || z < z0 || z > z1) return null;
  const j = floor((z - z0) / 17), shift = floor(chance(j, 3) * 14), i = floor((x - x0 + shift) / 27), k = i * 64 + j;
  let p = plots.get(k);
  if (p === undefined) {
    const a = x0 - shift + i * 27, b = z0 + j * 17, cx = a + 13.5, cz = b + 8.5, w = bank(cx, cz), way = min(road(cx - 9, cz, 40), road(cx + 9, cz, 40), road(cx, cz, 40)), hill = hypot(cx - HILL.x, cz - HILL.z);
    p = w < 19 || way < 11.5 || hill < HILL.r + 6 || chance(i + 7, j + 2) < 0.06 ? null : { a, b, y: round(plain(cx, cz) / 0.35) * 0.35 - 0.12, wet: chance(i, j) < 0.62, tall: chance(i + 3, j + 5) };
    plots.set(k, p);
  }
  return p;
}

const pad = (x, z, u, v) => {
  const k = min(u, v) * 0.7, a = max(0, abs(x) - u + k), b = max(0, abs(z) - v + k);
  return hypot(a, b) - k;
};
const plain = (x, z) => 0.55 + 1.1 * ss(-120, -420, z) + 1.5 * ss(-420, -900, z) + 0.8 * ss(300, 900, abs(x));
export function wild(x, z, fine = true) {
  const d = shoreline(x, z);
  if (d < -26) return BED;
  const r = d > -40 ? bank(x, z) : 260, k = d < r ? 0.2 : 0.5, w = min(d, r), low = max(d < r ? BED : -1.95 - min(2.4, RIVER.wide * 0.16), soft(WATER + w * k, 0.05, 0.5));
  if (w < 1 && (x < 110 || x > 180 || z < -520 || z > -485)) return low;
  const way = road(x, z), calm = ss(0.4, 5, way), away = ss(5, 70, w);
  let h = plain(x, z) + (noise(x * 0.011, z * 0.011) * 1.1 + noise(x * 0.036 + 7, z * 0.036) * 0.42 * calm) * away;
  for (const [a, b, s, t] of HILLS) {
    const e = hypot(x - a, z - b) / s;
    if (e < 1) h += t * hill(e) * (1 + 0.1 * noise(x * 0.02, z * 0.02) * ss(0.12, 0.4, e)) * away;
  }
  const up = ss(-880, -1460, z) + 0.6 * ss(840, 1060, abs(x)) * ss(-160, -460, z);
  if (up > 0) h += up * (30 + 30 * noise(x * 0.0051 + 2, z * 0.0051) + 26 * sqrt(noise(x * 0.0072, z * 0.0072 + 4) ** 2 + 0.03) + 9 * noise(x * 0.019, z * 0.019)) * away;
  h = max(h, 0.2 + 0.18 * h);
  for (const [a, b, u, v, y, s] of FLAT) {
    const e = pad(x - a, z - b, u, v) + 6 * noise(x * 0.04, z * 0.04);
    if (e < s) h = mix(h, y + 0.05 * noise(x * 0.12, z * 0.12), 1 - ss(0, s, e));
  }
  h = mix(low, h, ss(1, 13 + 9 * away, w));
  h += (0.1 * noise(x * 0.19, z * 0.19) + 0.05 * noise(x * 0.51, z * 0.51)) * calm * ss(3, 9, w);
  const p = plotAt(x, z);
  if (p) {
    const e = min(x - p.a, p.a + 27 - x, z - p.b, p.b + 17 - z);
    h = fine ? p.y + 0.36 * (1 - ss(0.6, 1.5, e)) : p.y + 0.05;
  }
  const [fx, fz, gx, gz] = FORD, u = gx - fx, v = gz - fz, t = min(1, max(0, ((x - fx) * u + (z - fz) * v) / (u * u + v * v))), f = hypot(x - fx - u * t, z - fz - v * t);
  return f < 9 ? max(h, mix(WATER - 0.34 + 0.05 * noise(x, z), h, ss(4, 9, f))) : h;
}

const RAMP = { a: [-84.5, -90.8], b: [-104, -106.4], from: 7.4, to: 1.72 };
export function height(x, z, fine) {
  let h = meet(x, z, fine);
  if (x > -128 && x < -74 && z < -76 && z > -134) {
    const e = pad(x + 107, z + 112, 8, 8), { a, b, from, to } = RAMP, u = b[0] - a[0], v = b[1] - a[1], t = min(1, max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))), d = hypot(x - a[0] - u * t, z - a[1] - v * t);
    if (e < 13) h = mix(h, h < 0.4 ? h : to, 1 - ss(0, 13, e));
    if (d < 15) h = mix(h, mix(from, to, t), (1 - ss(3.4, 15, d)) * ss(0.5, 5, beyond(x, z)));
  }
  return h;
}
function meet(x, z, fine) {
  const out = beyond(x, z);
  if (out > 60) return wild(x, z, fine);
  const flat = () => x < 18 ? ground(x, z) + (x < -29.4 ? 0.03 : 0) : BED;
  if (out <= 0) return z < -61.4 ? bluff(x, z) : flat();
  const k = ss(-67, -58, z), base = k < 1 ? k ? mix(bluff(x, z), flat(), k) : bluff(x, z) : flat();
  return mix(base, wild(x, z, fine), ss(0, 26 + 20 * ss(-66, -100, z), out));
}

export function cover(x, z, way = road(x, z)) {
  const n = noise(x * 0.31, z * 0.31) * 0.6 + noise(x * 0.9, z * 0.9) * 0.3, p = plotAt(x, z);
  let path = 1 - ss(0.1, 1.1, way + n * 0.7), wet = 0;
  for (const [a, b, u, v, , s] of FLAT) {
    const e = pad(x - a, z - b, u, v);
    if (e < 0 && s === 40) path = max(path, 0.62 * (1 - ss(-9, 0, e)) * (1 - ss(5, 14, way)));
  }
  const mart = pad(x + 224, z + 79, 33, 14);
  if (mart < 3) path = max(path, 0.88 * (1 - ss(-3, 3, mart + n * 2)));
  if (p) {
    const e = min(x - p.a, p.a + 27 - x, z - p.b, p.b + 17 - z);
    wet = ss(0.9, 1.6, e) * (p.wet ? 1 : 0.35);
    path = 0.4 * (1 - ss(0.4, 1.4, e));
  }
  return [path, wet, jungle(x, z)];
}
