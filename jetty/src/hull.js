const { min, max, abs, floor, sin, cos, atan2, hypot, PI } = Math;
const CELL = 0.2, U0 = -20, Y0 = -6, NU = 240, NY = 100, RING = Array.from({ length: 12 }, (_, i) => [sin(i * PI / 6), cos(i * PI / 6)]);

export function hullOf(scene, { into, axis, mid, deck, half, gate }) {
  let mesh;
  scene.traverse((o) => {
    if (/ship.*hull/.test(o.material?.name ?? "")) mesh = o;
  });
  if (!mesh) return null;
  mesh.updateWorldMatrix(true, false);
  const P = mesh.geometry.attributes.position, I = mesh.geometry.index, E = mesh.matrixWorld.elements, wide = new Float32Array(NU * NY).fill(-1), pts = [];
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i), b = P.getY(i), c = P.getZ(i), [u, v] = into(E[0] * a + E[4] * b + E[8] * c + E[12], E[2] * a + E[6] * b + E[10] * c + E[14]);
    pts.push([u, E[1] * a + E[5] * b + E[9] * c + E[13], abs(v - mid)]);
  }
  const put = (u, y, v) => {
    const i = floor((u - U0) / CELL), j = floor((y - Y0) / CELL);
    if (i >= 0 && i < NU && j >= 0 && j < NY) wide[i * NY + j] = max(wide[i * NY + j], v);
  };
  for (let t = 0, n = I ? I.count : P.count; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pts[I ? I.getX(t + k) : t + k]), n = Math.ceil(max(...[0, 1].flatMap((k) => [abs(a[k] - b[k]), abs(b[k] - c[k]), abs(a[k] - c[k])])) / 0.15) || 1;
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const p = i / n, q = j / n, r = 1 - p - q;
      put(a[0] * r + b[0] * p + c[0] * q, a[1] * r + b[1] * p + c[1] * q, a[2] * r + b[2] * p + c[2] * q);
    }
  }
  for (let i = 0; i < NU; i++) {
    let last = -1;
    for (let j = 0; j < NY; j++) {
      const k = i * NY + j;
      if (wide[k] < 0) continue;
      if (last >= 0) for (let m = last + 1; m < j; m++) wide[i * NY + m] = wide[i * NY + last] + (wide[k] - wide[i * NY + last]) * (m - last) / (j - last);
      last = j;
    }
  }
  const at = (i, j) => i < 0 || j < 0 || i >= NU || j >= NY ? -1 : wide[i * NY + j];
  const width = (u, y) => {
    const a = (u - U0) / CELL - 0.5, b = (y - Y0) / CELL - 0.5, i = floor(a), j = floor(b), p = a - i, q = b - j;
    const w = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], k = [(1 - p) * (1 - q), p * (1 - q), (1 - p) * q, p * q];
    if (at(Math.round(a), Math.round(b)) < 0) return -1;
    let sum = 0, all = 0;
    for (let n = 0; n < 4; n++) if (w[n] >= 0) sum += w[n] * k[n], all += k[n];
    return all ? sum / all : -1;
  };
  const full = (u, v, y) => {
    if (y > gate(u, v)) return false;
    const a = abs(v - mid), w = width(u, y);
    return a < w && (y < deck(u) - 0.1 || w > half(u) - 0.25 && a > min(half(u), w - 0.22));
  };
  const solid = (x, y, z) => full(...into(x, z), y);
  const near = (x, z, r) => {
    const [u, v] = into(x, z);
    return u > -20 - r && u < 26 + r && abs(v) < 7.5 + r;
  };
  const hit = (x, z, y, r, height, push) => {
    if (!near(x, z, r) || y > 14) return false;
    const n = Math.ceil(height / 0.35);
    let px = 0, pz = 0, any = false;
    for (let i = 0; i <= n; i++) {
      const h = y + height * i / n;
      if (solid(x, h, z)) any = true;
      for (const [a, b] of RING) if (solid(x + a * r, h, z + b * r)) {
        any = true;
        px -= a;
        pz -= b;
      }
      if (any && !push) return true;
    }
    if (any && push) {
      const l = hypot(px, pz);
      if (l > 0.01) {
        push.x += px / l * 0.03;
        push.z += pz / l * 0.03;
      }
    }
    return any;
  };
  const ray = (x, y, z, a, reach) => {
    if (!near(x, z, reach) || y > 14 || solid(x, y, z)) return null;
    const dx = sin(a), dz = cos(a);
    for (let d = 0.05; d <= reach; d += 0.05) if (solid(x + dx * d, y, z + dz * d)) {
      while (solid(x + dx * (d - 0.01), y, z + dz * (d - 0.01))) d -= 0.01;
      const hx = x + dx * d, hz = z + dz * d;
      let nx = 0, nz = 0;
      for (const [p, q] of RING) if (solid(hx + p * 0.18, y, hz + q * 0.18)) nx += p, nz += q;
      if (hypot(nx, nz) < 0.3) return { d, a };
      const [u, v] = into(hx, hz), side = v > mid ? 1 : -1, slope = (width(u + 0.3, y) - width(u - 0.3, y)) / 0.6, l = hypot(1, slope), n = [axis[0] * slope / l - axis[1] * side / l, axis[2] * slope / l - axis[3] * side / l], k = (n[0] * nx + n[1] * nz) / hypot(nx, nz);
      return { d, a: abs(k) > 0.75 && abs(slope) < 1.5 ? atan2(n[0] * k, n[1] * k) : atan2(nx, nz) };
    }
    return null;
  };
  const top = (x, z, lo, hi) => {
    if (!near(x, z, 0)) return -Infinity;
    for (let y = hi; y >= lo; y -= 0.05) if (solid(x, y, z)) return y >= hi - 0.001 ? -Infinity : y + 0.05;
    return -Infinity;
  };
  return { hit, ray, top, width, solid };
}
