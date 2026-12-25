import { Vector3 } from "three";
const { min, max, hypot } = Math;

export function trunk(world, points, r, y0 = -Infinity) {
  points.slice(1).forEach((b, i) => {
    const a = points[i];
    world.circles.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: r * (1.25 - 0.4 * i / points.length), y0: max(y0, min(a.y, b.y)), y1: max(a.y, b.y) });
  });
}

export const fronds = (world, m, at) => trunk(world, Array.from({ length: 4 }, (_, i) => new Vector3(0.9 * (i / 3) ** 2, i * 3, 0).applyMatrix4(m).add(at)), 0.19 * hypot(...m.elements.slice(4, 7)));

export function wedge(put, a, b, low, high, n = 6) {
  for (let i = 0; i < n; i++) {
    const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, y = min(high(u), high(v));
    if (y > low + 0.02) put(u, v, low, y);
  }
}

export function hoop(put, x, z, r, thick, y0, y1, n = 8) {
  const half = Math.PI / n, mid = r - thick / 2;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * half;
    put({ x: x + Math.cos(a) * mid, z: z + Math.sin(a) * mid, hx: thick / 2, hz: Math.tan(half) * r, a: -a, y0, y1 });
  }
}

export function along(points, step, put) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [c, d] = points[i], n = max(1, Math.round(hypot(c - a, d - b) / step));
    for (let j = 0; j < n; j++) put([a + (c - a) * j / n, b + (d - b) * j / n], [a + (c - a) * (j + 1) / n, b + (d - b) * (j + 1) / n]);
  }
}
