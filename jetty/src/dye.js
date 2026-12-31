import { hairpiece } from "./hero.js";
import { tengkolok } from "./tengkolok.js";
import { fitting } from "./physique.js";
import { CanvasTexture, SRGBColorSpace } from "three";
import { ss } from "./sums.js";
const { abs, ceil, floor, hypot, max, min, sin, PI } = Math;

export function pieces(meshes) {
  const out = { shirt: [], sarong: [], head: [] };
  for (const m of meshes) {
    const kind = /^clothes/.test(m.name) ? "clothes" : /^gear/.test(m.name) ? "gear" : null;
    if (!kind) continue;
    const { position: P, uv: U } = m.geometry.attributes, I = m.geometry.index, up = Array.from({ length: P.count }, (_, i) => i), seen = new Map();
    const top = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
    for (let i = 0; i < P.count; i++) {
      const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
      seen.has(k) ? up[top(i)] = top(seen.get(k)) : seen.set(k, i);
    }
    for (let i = 0; i < I.count; i += 3) up[top(I.getX(i))] = top(I.getX(i + 1)), up[top(I.getX(i + 1))] = top(I.getX(i + 2));
    const all = new Map();
    for (let i = 0; i < P.count; i++) {
      const k = top(i), b = all.get(k) ?? all.set(k, { x0: 9, x1: -9, y0: 9, y1: -9, u0: 9, u1: -9, v0: 9, v1: -9 }).get(k), x = P.getX(i), y = P.getY(i), u = U.getX(i), v = U.getY(i);
      Object.assign(b, { x0: min(b.x0, x), x1: max(b.x1, x), y0: min(b.y0, y), y1: max(b.y1, y), u0: min(b.u0, u), u1: max(b.u1, u), v0: min(b.v0, v), v1: max(b.v1, v) });
    }
    for (let i = 0; i < P.count; i++) {
      const b = all.get(top(i));
      (b.vertices ??= []).push(i);
    }
    for (const b of all.values()) {
      b.mesh = m;
      const wide = b.x1 - b.x0;
      if (kind === "clothes" && b.y1 > 1.2 && wide > 0.5) out.shirt.push(b);
      else if (kind === "clothes" && b.y1 > 0.85 && wide > 0.3) out.sarong.push(b);
      else if (b.y0 > 1.44 && wide < 0.25) out.head.push(b);
    }
  }
  return out;
}

const petal = (u, v, step) => {
  const a = u / step, b = v / step, i = floor(a), j = floor(b);
  if (i + j & 1) return 0;
  const x = a - i - 0.5, y = b - j - 0.5, r = hypot(x, y), t = Math.atan2(y, x);
  return ss(0.05, 0, r - 0.2 - 0.09 * Math.cos(t * 8)) * (r > 0.06 ? 1 : 0.2);
};
export const MOTIFS = {
  songket: (u, v) => max(petal(u, v, 0.014), petal(u + 0.007, v + 0.014, 0.028) * 0.8),
  check: (u, v) => max(abs(sin(u * PI / 0.026)) > 0.985 ? 0.8 : 0, abs(sin(v * PI / 0.026)) > 0.985 ? 0.8 : 0),
  batik: (u, v) => {
    const a = u / 0.03, b = v / 0.03, x = a - floor(a) - 0.5, y = b - floor(b) - 0.5, d = min(hypot(x, y - 0.24), hypot(x, y + 0.24), hypot(x - 0.24, y), hypot(x + 0.24, y));
    return ss(0.03, 0, abs(d - 0.18)) * 0.55;
  }
};

export function tint(px, w, h, dye, motif, thread, at = [0, 0], full = [w, h]) {
  const tally = new Map();
  let best = 0, base = 0;
  for (let i = 0; i < px.length; i += 16) {
    const s = px[i] + px[i + 1] + px[i + 2];
    if (px[i + 3] < 128 || s < 45) continue;
    const k = (px[i] * 20 / s | 0) * 400 + (px[i + 1] * 20 / s | 0) * 20, t = tally.get(k) ?? tally.set(k, [0, 0, 0, 0]).get(k);
    t[0]++;
    for (let c = 0; c < 3; c++) t[c + 1] += px[i + c];
    if (t[0] > best) best = t[0], base = t;
  }
  if (!base) return;
  const mid = base.slice(1).map((v) => v / base[0]), sum = mid[0] + mid[1] + mid[2], hue = mid.map((v) => v / sum);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], s = r + g + b;
    if (s < 24) continue;
    const off = hypot(r / s - hue[0], g / s - hue[1], b / s - hue[2]), keep = motif ? 0 : ss(0.05, 0.11, off) * ss(40, 110, s), dim = keep || off < 0.06 || !motif ? s / sum : min(1, s / sum);
    const k = motif ? (MOTIFS[motif]?.((x + at[0]) / full[0], (y + at[1]) / full[1]) ?? 0) : 0;
    for (let c = 0; c < 3; c++) {
      const cloth = dye[c] * (1 - k) + (thread?.[c] ?? 200) * k;
      px[i + c] = min(255, cloth * dim * (1 - keep) + px[i + c] * keep);
    }
  }
}

export function cuts(man, parts) {
  const fit = fitting(man, false);
  const styles = new Map(), skin = man.meshes.find(m=>m.name.startsWith("skin"));
  let top = -Infinity, previous = "", wrap;
  const points = skin.geometry.attributes.position;
  for (let i=0;i<points.count;i++) top = max(top, points.getY(i));
  return (shirt, head, dye, hair, face) => {
    for (const [key,o] of styles) o.visible = key === hair;
    if (hair && !styles.has(hair)) styles.set(hair, hairpiece(man,hair,top,!parts.head.length));
    if (head && !wrap) wrap = tengkolok(man, parts.head);
    wrap?.(head, dye);
    const key = (shirt || "") + (face || "");
    if (key === previous) return;
    previous = key;
    fit.cut(({ m, base, out }) => {
      if (m === skin && face) {
        const delta = new Float32Array(base.length);
        for (let j=0;j<base.length;j+=3) {
          const x = base[j], below = top-base[j+1], front = ss(.025,.09,base[j+2]);
          const jaw = ss(.104,.152,below)*ss(.222,.18,below);
          const cheek = ss(.078,.116,below)*ss(.173,.131,below);
          delta[j] = x * front * (face === "broad" ? .24*jaw : -.16*jaw + .085*cheek);
          delta[j+2] = .007 * front * (face === "broad" ? jaw : cheek) * ss(.01,.044,abs(x));
        }
        return delta;
      }
      const loose = shirt && parts.shirt.some(b => b.mesh === m);
      if (!loose) return;
      const delta = new Float32Array(base.length);
      for (const panel of parts.shirt) {
        if (panel.mesh !== m) continue;
        for (const i of panel.vertices) {
          const j = 3*i, x = abs(base[j]), y = base[j+1];
          const sleeve = ss(.18, .29, x), neck = ss(panel.y1, panel.y1-.1, y);
          const hem = ss(panel.y0, panel.y0 + .13, y);
          const ease = neck * (.018 * hem * (1 - sleeve) + .021 * sleeve * ss(panel.x1, panel.x1-.09, x));
          delta[j] = out[j] * ease;
          delta[j+1] = out[j+1] * ease * .45 - .005 * sleeve;
          delta[j+2] = out[j+2] * ease;
        }
      }
      return delta;
    });
  };
}

export function tailor(man) {
  const cloth = man.mats.cloth, was = cloth.map, parts = pieces(man.meshes), cut = cuts(man, parts);
  let canvas = null, g = null, map = null, now = "";
  return {
    parts,
    cut,
    dress(look) {
      const key = JSON.stringify(look);
      if (key === now || !was.image) return;
      now = key;
      if (!Object.keys(look).length) return void (cloth.map = was);
      if (!canvas) {
        canvas = Object.assign(document.createElement("canvas"), { width: was.image.width, height: was.image.height });
        g = canvas.getContext("2d", { willReadFrequently: true });
        map = new CanvasTexture(canvas);
        Object.assign(map, { flipY: was.flipY, wrapS: was.wrapS, wrapT: was.wrapT, anisotropy: was.anisotropy, colorSpace: SRGBColorSpace });
      }
      const { width: W, height: H } = canvas;
      g.drawImage(was.image, 0, 0);
      for (const [part, { dye, motif, thread }] of Object.entries(look)) for (const b of parts[part] ?? []) {
        const x = max(0, floor(b.u0 * W) - 3), y = max(0, floor(b.v0 * H) - 3), w = min(W - x, ceil((b.u1 - b.u0) * W) + 6), h = min(H - y, ceil((b.v1 - b.v0) * H) + 6), d = g.getImageData(x, y, w, h);
        tint(d.data, w, h, dye, motif, thread, [x, y], [W, H]);
        g.putImageData(d, x, y);
      }
      map.needsUpdate = true;
      cloth.map = map;
    }
  };
}
