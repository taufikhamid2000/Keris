import type { Splat } from "./ground";
import type { Vec2 } from "./logic";
import { ROAD_LINKS } from "./roads";

const CORE = 3.5;
const EDGE = 9;

/** Brush only the texels near a link, keeping the strongest stroke at joints and crossings. */
function roadMask(n: number, span: number, dry: (x: number, z: number) => boolean, links: readonly (readonly Vec2[])[]): Map<number, number> {
  const step = span / (n - 1);
  const half = span / 2;
  const mask = new Map<number, number>();
  for (const path of links) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lengthSquared = dx * dx + dz * dz;
    if (!lengthSquared) continue;
    const c0 = Math.max(0, Math.ceil((half - Math.max(a.x, b.x) - EDGE) / step));
    const c1 = Math.min(n - 1, Math.floor((half - Math.min(a.x, b.x) + EDGE) / step));
    const r0 = Math.max(0, Math.ceil((half - Math.max(a.z, b.z) - EDGE) / step));
    const r1 = Math.min(n - 1, Math.floor((half - Math.min(a.z, b.z) + EDGE) / step));
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      const x = half - col * step;
      const z = half - row * step;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSquared));
      const gap = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
      if (gap >= EDGE) continue;
      const v = Math.min(1, (EDGE - gap) / (EDGE - CORE));
      const strength = v * v * (3 - 2 * v);
      const at = row * n + col;
      if (strength > (mask.get(at) ?? 0) && dry(x, z)) mask.set(at, strength);
    }
  }
  return mask;
}

/** Work the road into the existing dirt layer, leaving the underlying heights and water alone. */
export function paintRoadLinks(splat: Splat, span: number, dry: (x: number, z: number) => boolean, links = ROAD_LINKS): void {
  const { a, b, n } = splat;
  for (const [at, strength] of roadMask(n, span, dry, links)) {
    const i = at * 4;
    let other = 0;
    for (let c = 0; c < 4; c++) {
      a[i + c] = Math.round(a[i + c] * (1 - strength));
      other += a[i + c];
    }
    for (let c = 1; c < 4; c++) {
      b[i + c] = Math.round(b[i + c] * (1 - strength));
      other += b[i + c];
    }
    b[i] = Math.max(0, 255 - other);
  }
}

/** When the terrain's weight map is unavailable, mark the same links on its plain-colour texture. */
export function roadAlbedo(image: HTMLImageElement, span: number, dry: (x: number, z: number) => boolean): HTMLCanvasElement | null {
  const n = image.naturalWidth;
  if (n < 2 || n !== image.naturalHeight) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, n, n);
  const dirt = [166, 135, 94];
  for (const [at, strength] of roadMask(n, span, dry, ROAD_LINKS)) {
    for (let c = 0; c < 3; c++) {
      const i = at * 4 + c;
      pixels.data[i] += (dirt[c] - pixels.data[i]) * strength * 0.85;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
