import { height, murk, ss, WATER } from "./map.js";
import { G } from "./shading.js";
import { WAVES } from "./swell.js";
const { cos, sin } = Math;

export const calm = (x, z) => ss(-64, 14, z) * ss(0.1, 2.4, WATER - height(x, z, false)) * (1 - murk(x, z));
export function lift(x, z, still) {
  const amp = G.uSwell.value ? G.uSwell.value * (still ?? calm(x, z)) : 0;
  let y = 0, sx = 0, sz = 0;
  if (amp > 0) for (const { x: a, z: b, k, w, h } of WAVES) {
    const f = (a * x + b * z) * k - w * G.uTime.value, c = cos(f) * h * k;
    y += sin(f) * h;
    sx += a * c;
    sz += b * c;
  }
  return { y: y * amp, sx: sx * amp, sz: sz * amp };
}
