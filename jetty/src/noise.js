import * as THREE from "three";
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const sm = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function lattice(p, dims, r) {
  const a = new Float32Array(p ** dims);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return a;
}
function field2(size, period, oct, seed) {
  const r = rng(seed), out = new Float32Array(size * size);
  let amp = 1, sum = 0;
  for (let o = 0, p = period; o < oct; o++, p *= 2, amp *= 0.52) {
    const L = lattice(p, 2, r);
    sum += amp;
    for (let y = 0; y < size; y++) {
      const fy = y / size * p, y0 = Math.floor(fy), ty = sm(fy - y0), a = y0 % p * p, b = (y0 + 1) % p * p;
      for (let x = 0; x < size; x++) {
        const fx = x / size * p, x0 = Math.floor(fx), tx = sm(fx - x0), c = x0 % p, d = (x0 + 1) % p;
        out[y * size + x] += amp * ((L[a + c] * (1 - tx) + L[a + d] * tx) * (1 - ty) + (L[b + c] * (1 - tx) + L[b + d] * tx) * ty);
      }
    }
  }
  let mn = 1e9, mx = -1e9;
  for (const v of out) {
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn);
  return out;
}
function noiseTex(size = 256) {
  const c = [field2(size, 4, 5, 11), field2(size, 8, 4, 23), field2(size, 16, 4, 37), field2(size, 5, 2, 51)], d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = c[k][i] * 255;
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
function noise3(size = 32) {
  const r = rng(77), out = new Float32Array(size ** 3);
  let amp = 1;
  for (let o = 0, p = 4; o < 3; o++, p *= 2, amp *= 0.5) {
    const L = lattice(p, 3, r);
    const at = (x, y, z) => L[(z % p * p + y % p) * p + x % p];
    for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * p, fy = y / size * p, fz = z / size * p, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz), tx = sm(fx - ix), ty = sm(fy - iy), tz = sm(fz - iz);
      let s = 0;
      for (let k = 0; k < 8; k++) {
        const a = k & 1, b = k >> 1 & 1, c = k >> 2;
        s += at(ix + a, iy + b, iz + c) * (a ? tx : 1 - tx) * (b ? ty : 1 - ty) * (c ? tz : 1 - tz);
      }
      out[(z * size + y) * size + x] += s * amp;
    }
  }
  let mn = 1e9, mx = -1e9;
  for (const v of out) {
    mn = Math.min(mn, v);
    mx = Math.max(mx, v);
  }
  const d = new Uint8Array(size ** 3);
  for (let i = 0; i < d.length; i++) d[i] = (out[i] - mn) / (mx - mn) * 255;
  const t = new THREE.Data3DTexture(d, size, size, size);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
function waterNormals(size = 256) {
  const r = rng(5), d = new Uint8Array(size * size * 4), X = new Float64Array(size * size), Y = new Float64Array(size * size);
  for (let i = 0; i < 46; i++) {
    const k = 2 + Math.pow(r(), 1.6) * 24, t = (r() - 0.5) * 2.4 + (r() < 0.25 ? 1.6 : 0), a = Math.round(Math.sin(t) * k), b = Math.round(Math.cos(t) * k), m = Math.pow(k, -1.45), p = r() * 6.283;
    const lo = (Math.min(a, 0) + Math.min(b, 0)) * (size - 1), hi = (Math.max(a, 0) + Math.max(b, 0)) * (size - 1), T = new Float64Array(hi - lo + 1);
    for (let q = 0; q < T.length; q++) T[q] = Math.cos((q + lo) / size * 6.28318 + p) * m;
    for (let y = 0, o = 0; y < size; y++) for (let x = 0; x < size; x++, o++) {
      const c = T[a * x + b * y - lo];
      X[o] += a * c;
      Y[o] += b * c;
    }
  }
  let s2 = 0;
  const g = new Float32Array(size * size * 2);
  for (let i = 0; i < size * size; i++) {
    g[i * 2] = X[i];
    g[i * 2 + 1] = Y[i];
    s2 += X[i] * X[i] + Y[i] * Y[i];
  }
  const n = 0.3 / Math.sqrt(s2 / (size * size * 2));
  for (let i = 0; i < size * size; i++) {
    d[i * 4] = THREE.MathUtils.clamp(g[i * 2] * n * 127 + 128, 0, 255);
    d[i * 4 + 1] = THREE.MathUtils.clamp(g[i * 2 + 1] * n * 127 + 128, 0, 255);
    d[i * 4 + 2] = 255;
    d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export {
  noise3,
  noiseTex,
  rng,
  waterNormals
};
