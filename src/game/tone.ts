// The tone map the renderer draws with (three's ACES filmic) and its inverse, as GLSL for the High look (postfx.ts)
// and as plain numbers for the tests. With the High look on, the world is drawn into a float picture and tone-mapped
// once at the end; a shader that knows the colour it wants on screen (the sky dome, painted in screen colours) goes
// through the inverse, so the tone map at the end hands that colour back.
type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

/** three's ACESInputMat and ACESOutputMat, by rows */
const IN: Mat3 = [
  [0.59719, 0.35458, 0.04823],
  [0.076, 0.90834, 0.01566],
  [0.0284, 0.13383, 0.83777],
];
const OUT: Mat3 = [
  [1.60475, -0.53108, -0.07367],
  [-0.10208, 1.10813, -0.00605],
  [-0.00327, -0.07276, 1.07602],
];

function invert(m: Mat3): Mat3 {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}
const IN_INV = invert(IN);
const OUT_INV = invert(OUT);

/** past this (a share of full white, per channel) the inverse runs off toward infinity, so it stops here */
export const INVERSE_TOP = 0.985;

const mul = (m: Mat3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];
const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
// fit() solved for v: a quadratic, the root at or above zero
const unfit = (y: number) => {
  const A = 0.983729 * y - 1;
  const B = 0.432951 * y - 0.0245786;
  const C = 0.238081 * y + 0.000090537;
  return (-B - Math.sqrt(B * B - 4 * A * C)) / (2 * A);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** The tone map (exposure already applied): scene light in, linear screen colour (0..1) out. */
export function acesTone(c: Vec3): Vec3 {
  const v = mul(IN, [c[0] / 0.6, c[1] / 0.6, c[2] / 0.6]);
  return mul(OUT, [fit(v[0]), fit(v[1]), fit(v[2])]).map(clamp01) as Vec3;
}

/** The scene light that acesTone turns into the linear screen colour y (each channel below INVERSE_TOP). */
export function acesInverse(y: Vec3): Vec3 {
  const v = mul(OUT_INV, y).map((x) => Math.min(INVERSE_TOP, Math.max(0, x))) as Vec3;
  const u = mul(IN_INV, [unfit(v[0]), unfit(v[1]), unfit(v[2])]);
  return [u[0] * 0.6, u[1] * 0.6, u[2] * 0.6];
}

/** a matrix (by rows) as a GLSL mat3, which takes columns */
const glsl = (m: Mat3) => `mat3(${[0, 1, 2].map((c) => `vec3(${m.map((r) => r[c].toFixed(6)).join(", ")})`).join(", ")})`;

/** acesTone in GLSL: vec3 acesTone(vec3 c), exposure already applied */
export const ACES_GLSL = `
vec3 acesFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 acesTone(vec3 c) {
  c = ${glsl(IN)} * (c / 0.6);
  return clamp(${glsl(OUT)} * acesFit(c), 0.0, 1.0);
}
`;

/** acesInverse in GLSL: vec3 acesInverse(vec3 y) */
export const ACES_INVERSE_GLSL = `
vec3 acesUnfit(vec3 y) {
  vec3 A = 0.983729 * y - 1.0;
  vec3 B = 0.4329510 * y - 0.0245786;
  vec3 C = 0.238081 * y + 0.000090537;
  return (-B - sqrt(B * B - 4.0 * A * C)) / (2.0 * A);
}
vec3 acesInverse(vec3 y) {
  vec3 v = clamp(${glsl(OUT_INV)} * y, 0.0, ${INVERSE_TOP.toFixed(3)});
  return ${glsl(IN_INV)} * acesUnfit(v) * 0.6;
}
`;
