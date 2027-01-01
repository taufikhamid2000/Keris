import { GYM } from "./hujan.js";
import { GLOWS, buildLane } from "./kampung.js";
import { equipment } from "./workout.js";
import * as THREE from "three";
import { DOORS, LOW, ROOMS, SHELL, STEPS, YARD } from "./denah.js";
import { GB, mat4 } from "./kit.js";
import { rng } from "./noise.js";
import { Sprout, banana, keladi, pandan, shrub } from "./plants.js";
import { patch } from "./shading.js";
import { dusun, nyiur } from "./trees.js";
const { sin, cos, abs, min, max, hypot, atan2, floor, round, PI } = Math, V3 = THREE.Vector3, UP = 40;
const CREAM = [0.62, 0.58, 0.47], DARK = [0.24, 0.16, 0.1], TEAK = [0.42, 0.24, 0.12], STONE = [0.34, 0.33, 0.31], MINT = [0.3, 0.52, 0.47];
export const LAMPS = [
  { at: [0.85, 2.32, 8.3], c: [1, 0.68, 0.36], power: 7 },
  { at: [4.4, 4.5, 18.7], c: [0.72, 0.86, 1], power: 62 },
  { at: [-8.4, 1.5, 8], c: [1, 0.62, 0.3], power: 6 },
  { at: [-4.5, 1.5, 22.9], c: [1, 0.7, 0.4], power: 8 }
];
const vec = (a) => `vec3(${a.map((v) => v.toFixed(3)).join()})`, P = ROOMS.porch;
export const YARD_HERO = { value: new THREE.Vector4(0, 0, 0, 0) };
export const PORCH = { value: 1 }, DAMP = { value: 1 }, LANES = { value: 0 };
const MORE = `
#if NUM_POINT_LIGHTS > 0
if(uLane>.5){ vec3 wn=inverseTransformDirection(normal,viewMatrix), q, e; float d;
${GLOWS.map((l) => `q=${vec([l.at[0], l.at[1] + UP, l.at[2]])}-vWPos; d=dot(q,q); if(d<170.){ e=q/sqrt(d); reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor)*${vec(l.c.map((v) => v * l.power))}*max(0.,dot(wn,e)*.85+.15)*smoothstep(170.,60.,d)/(d+.25)*${l.at[1] > 3 ? "smoothstep(-.1,.35,e.y)" : "1."}; }`).join("\n")} }
#endif`;
const CUT = `if(uWho.w>.5){
  vec3 ca=uWho.xyz-cameraPosition;
  float t=clamp(dot(vWPos-cameraPosition,ca)/max(dot(ca,ca),.01),0.,1.);
  float veil=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  if(t<.88&&length(vWPos-cameraPosition-ca*t)<.28+.42*veil) discard;
}
#include <map_fragment>`;
const LIGHT = `uniform vec4 uWho;
uniform float uPud,uPorch,uWet,uLane;
bool yardLamp(int n, out vec3 at, out vec3 c){ ${LAMPS.map((l, i) => `if(n==${i + 3}){ at=${vec([l.at[0], l.at[1] + UP, l.at[2]])}; c=${vec(l.c.map((v) => v * l.power))}; return true; }`).join(" ")} return false; }
float decked(vec3 at){ if(at.y<${UP}.||vWPos.y>${UP}.-.04) return 1.; vec3 q=mix(at,vWPos,(at.y-${UP}.)/(at.y-vWPos.y)); vec2 e=max(vec2(${P[0].toFixed(2)},6.8)-q.xz,q.xz-vec2(${P[2].toFixed(2)},${P[3].toFixed(2)})); return smoothstep(-.06,.06,max(e.x,e.y)); }`;
const DRAW = THREE.ShaderChunk.lights_fragment_begin.replace("getPointLightInfo( pointLight, geometryPosition, directLight );", `if(i>2){ vec3 lat,lc; if(yardLamp(i,lat,lc)){ pointLight.position=(viewMatrix*vec4(lat,1.)).xyz; pointLight.color=i==3?lc*decked(lat)*uPorch:lc; pointLight.distance=34.; pointLight.decay=2.; } else pointLight.color=vec3(0.); }
 $&`);
const WET = `{ vec3 wn=inverseTransformDirection(normal,viewMatrix); float roof=smoothstep(.2,-.2,max(max(${(SHELL[0] - 0.7).toFixed(2)}-vWPos.x,vWPos.x-${(SHELL[2] + 0.7).toFixed(2)}),vWPos.z-7.6)); roof=max(roof,smoothstep(.15,-.15,max(max(-1.6-vWPos.x,vWPos.x-3.3),vWPos.z-9.6))); float shed=smoothstep(.15,-.15,max(max(${GYM[0].toFixed(2)}-vWPos.x,vWPos.x-${GYM[2].toFixed(2)}),max(${GYM[1].toFixed(2)}-vWPos.z,vWPos.z-${GYM[3].toFixed(2)})))*step(vWPos.y,${(UP + 1).toFixed(1)}); roof=max(roof,shed);
 float up=uWet*step(0.,uPud)*smoothstep(.55,.95,wn.y)*(1.-roof*step(vWPos.y,${UP + 2}.)), pool=max(uPud,0.)*up*smoothstep(.5,.6,texture2D(uNoise,vWPos.xz*.11).r);
 diffuseColor.rgb*=1.-.3*up-.3*pool; roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,.42),up),.07,pool); normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),pool*.96)); }
#include <lights_physical_fragment>`;

export function buildYard({ planks, paint, layer, windows, glow, chair }) {
  const root = new THREE.Group(), r = rng(311), bins = {}, doors = [], M0 = new THREE.Matrix4();
  let M = M0;
  const skin = (over, wet = 0) => {
    const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, ...over }), "plain", { shade: 1, extra: "float yard=1.;", fragPars: LIGHT }), base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      base(s);
      s.uniforms.uPud = { value: wet };
      s.uniforms.uPorch = PORCH;
      s.uniforms.uWet = DAMP;
      s.uniforms.uLane = LANES;
      s.uniforms.uWho = YARD_HERO;
      s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", CUT);
      s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", DRAW + MORE).replace("#include <lights_physical_fragment>", WET);
    };
    return m;
  };
  const show = (geo, mat, to = root) => {
    const o = new THREE.Mesh(geo, mat);
    o.receiveShadow = true;
    to.add(o);
    return o;
  };
  const tiled = (w, h, draw, plain) => {
    const t = paint(w, h, draw);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (plain) t.colorSpace = THREE.NoColorSpace;
    return t;
  };
  const bin = (name, mat) => bins[name] = { gb: new GB(), mat };
  bin("wall", skin(planks("distressed_painted_planks")));
  bin("wood", skin({ ...planks("white_planks_clean"), roughness: 0.8 }));
  bin("plain", skin({}));
  bin("zinc", skin({ roughness: 0.55, map: tiled(256, 256, (g, w) => {
    g.fillStyle = "#c4c6c4";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "122,66,34" : "70,72,70"},${r() * 0.2})`;
      g.fillRect(floor(r() * 32) * 8, r() * w, 6, 12 + r() * 90);
    }
    g.fillStyle = "rgba(30,24,20,.6)";
    g.fillRect(0, 0, w, 3);
  }), normalMap: tiled(256, 4, (g, w) => {
    for (let x = 0; x < w; x++) {
      g.fillStyle = `rgb(${round(128 + 92 * cos(x / 16 * PI))},128,${round(170 + 60 * abs(sin(x / 16 * PI)))})`;
      g.fillRect(x, 0, 1, 4);
    }
  }, true) }));
  bin("grass", skin({ map: tiled(512, 512, (g, w) => {
    g.fillStyle = "#414c24";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = ["#5a6b38", "#33451f", "#6e6b3a", "#4c3f26", "#48592c"][floor(r() * 5)];
      g.fillRect(r() * w, r() * w, 1 + r() * 2, 2 + r() * 6);
    }
  }), roughness: 1 }, -1));
  bin("road", skin({ map: tiled(256, 256, (g, w) => {
    g.fillStyle = "#5b5c5e";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = r() < 0.5 ? "#4a4b4d" : "#6f7072";
      g.fillRect(r() * w, r() * w, 2, 2);
    }
  }) }, 1));
  const box = (b, [x0, y0, z0], [x1, y1, z1], tint = CREAM, k = 1.4, flip = false, rx = 0) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), Q = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    for (let i = 0; i < Q.count; i++) {
      const x = Q.getX(i) + m[0], y = Q.getY(i) + m[1], z = Q.getZ(i) + m[2], [u, v] = abs(N.getX(i)) > 0.5 ? [z, y] : abs(N.getY(i)) > 0.5 ? [x, z] : [x, y];
      U.setXY(i, (flip ? v : u) / k, (flip ? u : v) / k);
    }
    bins[b].gb.add(g, M.clone().multiply(mat4(m, 0, 1, rx)), { tint });
  };
  const add = (b, g, at, tint, ry = 0, s = 1, rx = 0, rz = 0) => bins[b].gb.add(g, M.clone().multiply(mat4(at, ry, s, rx, rz)), { tint });
  const pipe = (at, r0, r1, h, tint, { rx = 0, rz = 0, ry = 0, n = 10, b = "plain" } = {}) => add(b, new THREE.CylinderGeometry(r1, r0, h, n), at, tint, ry, 1, rx, rz);
  const lathe = (at, line, tint, n = 20) => add("plain", new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), n), at, tint);
  const sheet = (b, pts, uv, tint) => {
    const g = new THREE.BufferGeometry(), n = new V3().subVectors(pts[1], pts[0]).cross(new V3().subVectors(pts[2], pts[0])).normalize();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((p) => p.toArray()), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(pts.flatMap(() => n.toArray()), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.flat(), 2));
    g.setIndex(pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
    bins[b].gb.add(g, M, { tint });
  };
  const slope = (at, u0, u1, v0, v1, tint) => {
    const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => new V3(...at(u, v)));
    const run = q[0].distanceTo(q[3]);
    const n = new V3().subVectors(q[1], q[0]).cross(new V3().subVectors(q[2], q[0]));
    if (n.y < 0) q.reverse();
    const uv = q.map((p) => [(abs(q[0].x - q[1].x) > 0.1 ? p.x : p.z) / 1.6, (p.y - q[2].y) / max(0.05, abs(q[0].y - q[2].y)) * run / 1.8]);
    sheet("zinc", q, uv, tint);
  };
  const gable = ({ x0, x1, z0, z1, y, top, over = 0.65, side = 0.6, roof, wall, front = true, trim = CREAM }) => {
    const mid = (z0 + z1) / 2, k = (top - y) / (mid - z0), at = (s, end) => (u, v) => [u, top - k * v, mid + s * v], half = mid - z0;
    slope(at(-1), x0 - side, x1 + side, 0, half + over, roof);
    if (front === true) slope(at(1), x0 - side, x1 + side, 0, half + over, roof);
    else {
      slope(at(1), x0 - side, x1 + side, 0, half, roof);
      slope(at(1), x0 - side, front[0], half, half + over, roof);
      slope(at(1), front[1], x1 + side, half, half + over, roof);
    }
    for (const x of [x0, x1]) sheet("wall", [new V3(x, y, z0), new V3(x, y, z1), new V3(x, top, mid)], [[z0 / 1.5, 0], [z1 / 1.5, 0], [mid / 1.5, (top - y) / 1.5]], wall);
    const l = hypot(half + over, k * (half + over));
    for (const x of [x0 - side, x1 + side]) for (const s of [-1, 1]) {
      const c = [x, top - k * (half + over) / 2 - 0.05, mid + s * (half + over) / 2];
      box("wood", [c[0] - 0.02, c[1] - 0.09, c[2] - l / 2], [c[0] + 0.02, c[1] + 0.09, c[2] + l / 2], trim, 1.2, false, s * atan2(k, 1));
    }
    box("zinc", [x0 - side, top - 0.03, mid - 0.14], [x1 + side, top + 0.03, mid + 0.14], roof.map((v) => v * 0.8));
  };
  const teeth = (x0, x1, y, z, tint) => {
    const n = round((x1 - x0) / 0.14), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) sheet("wood", [new V3(x0 + i * w, y, z), new V3(x0 + (i + 0.5) * w, y - 0.13, z), new V3(x0 + (i + 1) * w, y, z)], [[0, 0], [0.05, 0.1], [0.1, 0]], tint);
  };
  const curtain = (c0, c1) => paint(128, 128, (g, w) => {
    const s = g.createLinearGradient(0, 0, 0, w);
    s.addColorStop(0, c0);
    s.addColorStop(1, c1);
    g.fillStyle = s;
    g.fillRect(0, 0, w, w);
    for (let x = 0; x < w; x += 7) {
      const d = abs(x - 64) / 64;
      g.fillStyle = `rgba(50,18,6,${0.1 + 0.42 * d * (0.5 + 0.5 * sin(x))})`;
      g.fillRect(x, 0, 6, w);
    }
    g.fillStyle = "#1a120c";
    for (const x of [0, 40, 84, 124]) g.fillRect(x, 0, 4, w);
    g.fillRect(0, 34, w, 4);
  });
  const shine = new THREE.MeshBasicMaterial({ map: curtain("#fff0cc", "#e8a860"), vertexColors: true, fog: false }), lit = new GB();
  const light = ([x, y, z], w, h, tint) => lit.add(new THREE.PlaneGeometry(w, h), M.clone().multiply(mat4([x, y, z])), { tint });
  const WARM = [0.95, 0.72, 0.42], COOL = [0.5, 0.72, 0.85], OFF = [0.012, 0.014, 0.02];
  const pane = (x, y, z, w, h, tint, trim) => {
    light([x, y, z + 0.012], w, h, tint);
    for (const [a, b, c, d] of [[x - w / 2 - 0.08, y - h / 2 - 0.08, x + w / 2 + 0.08, y - h / 2], [x - w / 2 - 0.08, y + h / 2, x + w / 2 + 0.08, y + h / 2 + 0.08], [x - w / 2 - 0.08, y - h / 2, x - w / 2, y + h / 2], [x + w / 2, y - h / 2, x + w / 2 + 0.08, y + h / 2]]) box("wood", [a, b, z], [c, d, z + 0.05], trim);
    for (const s of [-1, 1]) box("wood", [x + s * (w * 0.75 + 0.1) - w / 4, y - h / 2, z], [x + s * (w * 0.75 + 0.1) + w / 4, y + h / 2, z + 0.035], trim.map((v) => v * 0.7), 0.5, true);
  };

  const house = ({ at, turn, w = 8, d = 6, f = 1.1, wall, roof, trim = CREAM, panes = [WARM, OFF, WARM], door = OFF, block = false, bulb = 0 }) => {
    M = mat4([at[0], LOW, at[1]], turn);
    const a = w / 2, b = d / 2, h = 2.6, y = f + h;
    box(block ? "plain" : "wall", [-a, f, -b], [a, y, b], wall, 1.5);
    if (block) box("plain", [-a, 0, -b], [a, f, b], [0.42, 0.41, 0.38]);
    else for (let i = 0; i < 4; i++) for (const z of [-b + 0.1, 0, b - 0.1]) box("plain", [-a + 0.1 + i * (w - 0.4) / 3, 0, z - 0.1], [-a + 0.3 + i * (w - 0.4) / 3, f, z + 0.1], STONE);
    box("wood", [-a - 0.03, f - 0.14, -b - 0.03], [a + 0.03, f, b + 0.03], trim, 1.2);
    gable({ x0: -a, x1: a, z0: -b, z1: b, y, top: y + 1.7, roof, wall, trim });
    const p = w * 0.26, z1 = b + 1.9;
    box("wood", [-p, f - 0.1, b], [p, f, z1], DARK, 1.2);
    for (const x of [-p + 0.06, p - 0.06]) box("wood", [x - 0.05, 0, z1 - 0.12], [x + 0.05, f + 2.15, z1 - 0.02], trim);
    slope((u, v) => [u, y - 0.12 - v * 0.18, b + v], -p - 0.35, p + 0.35, 0, 2.3, roof);
    teeth(-p - 0.35, p + 0.35, y - 0.54, z1 + 0.38, trim);
    for (const [q, s] of [[-p, 0.5], [p, -0.5]]) box("wood", [min(q, s), f + 0.76, z1 - 0.1], [max(q, s), f + 0.82, z1 - 0.04], trim);
    for (let x = -p + 0.18; x < p; x += 0.17) if (abs(x) > 0.5) box("wood", [x - 0.015, f, z1 - 0.085], [x + 0.015, f + 0.78, z1 - 0.055], trim);
    for (let i = 0; i < 5; i++) box("plain", [-0.6, 0, z1 + i * 0.27], [0.6, f * (1 - i / 5) - 0.1, z1 + 0.27 + i * 0.27], STONE);
    light([0, f + 1, b + 0.012], 0.95, 2, door);
    panes.forEach((c, i) => c && pane((i - 1) * a * 0.64 + (i === 1 ? a * 0.24 : 0), f + 1.45, b, 0.9, 1.05, c, trim));
    if (bulb) {
      add("plain", new THREE.SphereGeometry(0.01, 4, 3), [0, f + 2.2, b + 1], DARK);
      lit.add(new THREE.SphereGeometry(0.06, 10, 8), M.clone().multiply(mat4([0, f + 2.2, b + 1])), { tint: [4, 2.8, 1.5] });
    }
    M = M.clone().multiply(mat4([0, 0, 0], PI));
    pane(a * 0.4, f + 1.45, b, 0.9, 1, panes[2] ?? OFF, trim);
    M = mat4([at[0], LOW, at[1]], turn).multiply(mat4([0, 0, 0], PI / 2));
    pane(b * 0.2, f + 1.45, a, 0.9, 1, panes[0] ?? OFF, trim);
    M = M0;
  };
  const RED = [0.36, 0.13, 0.09], GREY = [0.3, 0.32, 0.33], GREEN = [0.13, 0.24, 0.19], BLUE = [0.14, 0.22, 0.32];
  house({ at: [-12.4, 8], turn: PI / 2, wall: [0.55, 0.45, 0.22], roof: RED, panes: [WARM, null, COOL], door: WARM, bulb: 1 });
  house({ at: [16.6, 9.5], turn: -PI / 2, w: 9, wall: [0.22, 0.4, 0.52], roof: GREY, panes: [WARM, null, OFF] });
  house({ at: [-4.5, 27], turn: PI, wall: [0.62, 0.59, 0.5], roof: GREEN, trim: [0.2, 0.34, 0.27], panes: [WARM, null, WARM], bulb: 1 });
  house({ at: [7.6, 27.8], turn: PI, w: 9.5, d: 7, f: 0.5, wall: [0.5, 0.33, 0.24], roof: BLUE, panes: [COOL, null, COOL], block: true });
  house({ at: [-17.5, 26.5], turn: PI * 0.9, wall: [0.38, 0.48, 0.34], roof: GREY, panes: [OFF, null, WARM] });
  house({ at: [20, 27], turn: -PI * 0.92, wall: [0.55, 0.5, 0.4], roof: RED, panes: [WARM, null, WARM] });
  house({ at: [13.6, -8], turn: PI * 0.96, wall: [0.5, 0.42, 0.3], roof: GREY, panes: [OFF, null, WARM] });
  house({ at: [-10, -7], turn: PI * 1.04, wall: [0.3, 0.42, 0.4], roof: RED, panes: [WARM, null, WARM] });

  const [X0, Z0, X1, Z1] = SHELL, T = 0.05, eave = 2.76, F = DOORS.front;
  const clad = (axis, c0, c1, from, to, holes) => {
    const put = (a, b, y0, y1) => b > a && y1 > y0 && box("wall", axis === "x" ? [a, y0, c0] : [c0, y0, a], axis === "x" ? [b, y1, c1] : [c1, y1, b], MINT, 1.5);
    let at = from;
    for (const [a, b, y0, y1] of holes) {
      put(at, a, -0.16, eave);
      put(a, b, -0.16, y0);
      put(a, b, y1, eave);
      for (const [p, q, u, v] of [[a - 0.09, a, y0 ? y0 - 0.09 : 0, y1 + 0.09], [b, b + 0.09, y0 ? y0 - 0.09 : 0, y1 + 0.09], [a, b, y1, y1 + 0.09], ...y0 ? [[a, b, y0 - 0.09, y0]] : []]) {
        const o0 = c0 > 0 ? c0 : c0 - 0.03, o1 = c0 > 0 ? c1 + 0.03 : c1;
        box("wood", axis === "x" ? [p, u, o0] : [o0, u, p], axis === "x" ? [q, v, o1] : [o1, v, q], CREAM);
      }
      at = b;
    }
    put(at, to, -0.16, eave);
  };
  clad("x", Z1 - 0.03, Z1 + 0.02, X0, X1, [[-1.9, -0.7, 1, 2.15], [F[0], F[2], 0, 2.1]]);
  clad("z", X0 - 0.02, X0 + 0.03, Z0, Z1, [[3.75, 5.25, 1, 2.15]]);
  clad("z", X1 - 0.03, X1 + 0.02, Z0, Z1, [[4.3, 5.2, 1, 2.1]]);
  pane(4.2, 1.55, Z1 + 0.02, 1, 1.1, OFF, CREAM);
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) box("wood", [x - 0.08, -0.2, z - 0.08], [x + 0.08, eave, z + 0.08], CREAM);
  for (let x = X0 + 0.15; x < X1; x += 2.02) for (const z of [Z0 + 0.15, 0.6, 3.6, Z1 - 0.15]) {
    box("plain", [x - 0.13, LOW, z - 0.13], [x + 0.13, -0.16, z + 0.13], STONE);
    box("plain", [x - 0.2, LOW, z - 0.2], [x + 0.2, LOW + 0.16, z + 0.2], STONE);
  }
  box("wood", [X0, -0.22, Z0], [X1, -0.1, Z1], DARK);
  gable({ x0: X0, x1: X1, z0: Z0, z1: Z1, y: eave, top: 4.9, roof: [0.34, 0.15, 0.1], wall: MINT, front: [-1.6, 3.3] });

  const [A, , B, C] = P, mid = (A + B) / 2, crest = 3.55, low = 2.42, half = mid + 1.55, k = (crest - low) / half, bound = 9.75;
  box("wood", [A, -0.1, 6.92], [B, -0.05, C], DARK);
  for (let i = 0, n = 20, w = (B - A) / n; i < n; i++) box("wood", [A + i * w + 0.006, -0.05, 6.93], [A + (i + 1) * w - 0.006, 0, C], TEAK.map((v) => v * (0.8 + r() * 0.4)), 1.2, true);
  for (const x of [A + 0.07, B - 0.07]) for (const z of [7.02, C - 0.08]) {
    box("wood", [x - 0.055, 0, z - 0.055], [x + 0.055, low + 0.12, z + 0.055], CREAM);
    box("plain", [x - 0.12, LOW, z - 0.12], [x + 0.12, -0.05, z + 0.12], STONE);
  }
  for (const x of [STEPS[0] - 0.05, STEPS[2] + 0.05]) box("wood", [x - 0.045, 0, C - 0.12], [x + 0.045, low, C - 0.03], CREAM);
  const rail = (axis, c, from, to) => {
    for (const [y, h, w] of [[0.88, 0.055, 0.035], [0.12, 0.04, 0.02]]) box("wood", axis === "x" ? [from, y, c - w] : [c - w, y, from], axis === "x" ? [to, y + h, c + w] : [c + w, y + h, to], CREAM);
    const n = round((to - from) / 0.13);
    for (let i = 1; i < n; i++) {
      const q = from + (to - from) * i / n;
      box("wood", axis === "x" ? [q - 0.014, 0.14, c - 0.014] : [c - 0.014, 0.14, q - 0.014], axis === "x" ? [q + 0.014, 0.88, c + 0.014] : [c + 0.014, 0.88, q + 0.014], CREAM);
    }
  };
  rail("z", A + 0.07, 7.05, C - 0.1);
  rail("z", B - 0.07, 7.05, C - 0.1);
  rail("x", C - 0.075, A + 0.1, STEPS[0] - 0.08);
  rail("x", C - 0.075, STEPS[2] + 0.08, B - 0.1);
  for (const s of [-1, 1]) {
    const at = (u, v) => [mid + s * v, crest - k * v, u];
    slope(at, 6.93, bound, 0, half, [0.34, 0.15, 0.1]);
    slope(at, 5.25, 6.95, 0, (crest - 2.95) / k, [0.34, 0.15, 0.1]);
    const l = hypot(half, crest - low), c = [mid + s * half / 2, (crest + low) / 2 - 0.05];
    add("wood", new THREE.BoxGeometry(l, 0.2, 0.04), [c[0], c[1], bound], CREAM, 0, 1, 0, -s * atan2(k, 1));
  }
  box("wood", [A - 0.3, low - 0.02, 9.17], [B + 0.3, low + 0.12, 9.29], CREAM);
  box("wood", [A, low - 0.02, 6.97], [B, low + 0.1, 7.07], CREAM);
  sheet("wall", [new V3(mid - (crest - low - 0.15) / k, low + 0.1, 9.23), new V3(mid + (crest - low - 0.15) / k, low + 0.1, 9.23), new V3(mid, crest - 0.05, 9.23)], [[0, 0], [2.4, 0], [1.2, 0.7]], MINT);
  for (let i = -6; i <= 6; i++) {
    const a = i / 6 * 1.12, l = 0.62;
    add("wood", new THREE.BoxGeometry(0.035, l, 0.03), [mid + sin(a) * (l / 2 + 0.1), low + 0.14 + cos(a) * (l / 2 + 0.05), 9.27], CREAM, 0, 1, 0, -a);
  }
  teeth(A - 0.3, B + 0.3, low - 0.02, 9.3, CREAM);
  const steps = 6, rise = -LOW / steps, run = (STEPS[3] - STEPS[1]) / (steps - 1);
  for (let i = 0; i < steps - 1; i++) box("plain", [STEPS[0] + 0.12, LOW, C + i * run], [STEPS[2] - 0.12, -(i + 1) * rise, C + (i + 1) * run], [0.4, 0.38, 0.34].map((v) => v * (0.9 + r() * 0.2)));
  for (const x of [STEPS[0], STEPS[2] - 0.13]) {
    const l = hypot(STEPS[3] - C, -LOW), c = [(C + STEPS[3]) / 2, LOW / 2 + 0.06];
    box("plain", [x, c[1] - 0.24, c[0] - l / 2], [x + 0.13, c[1] + 0.12, c[0] + l / 2], [0.5, 0.48, 0.42], 1, false, atan2(-LOW, STEPS[3] - C));
    box("plain", [x - 0.05, LOW, STEPS[3] - 0.08], [x + 0.18, LOW + 0.62, STEPS[3] + 0.14], [0.5, 0.48, 0.42]);
  }
  const lampAt = LAMPS[0].at;
  pipe([lampAt[0], (lampAt[1] + crest) / 2 + 0.06, lampAt[2]], 0.008, 0.008, crest - lampAt[1] - 0.12, DARK);
  lathe([lampAt[0], lampAt[1] + 0.02, lampAt[2]], [[0.17, 0], [0.06, 0.08], [0.025, 0.13], [0, 0.13]], [0.2, 0.3, 0.24]);
  const bulb = new GB();
  bulb.add(new THREE.SphereGeometry(0.05, 12, 10), mat4([lampAt[0], lampAt[1] - 0.02, lampAt[2]]), { tint: [6, 4.2, 2.2] });

  const pot = (x, y, z, s, tint) => lathe([x, y, z], [[0, 0], [0.11 * s, 0], [0.16 * s, 0.24 * s], [0.18 * s, 0.24 * s], [0.18 * s, 0.29 * s], [0.15 * s, 0.29 * s], [0.14 * s, 0.25 * s], [0, 0.25 * s]], tint, 16);
  const green = (g, x, y, z, ry = 0, s = 1) => {
    const n = g.attributes.color.itemSize, c = [];
    if (n === 4) for (let i = 0; i < g.attributes.color.count; i++) c.push(g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i));
    const from = bins.plain.gb.c.length;
    bins.plain.gb.add(g, mat4([x, y, z], ry, s));
    const order = [...new Set(g.index.array)], out = bins.plain.gb.c;
    order.forEach((q, i) => {
      for (let j = 0; j < 3; j++) out[from + i * 3 + j] = c[q * 3 + j] * 1.5;
    });
  };
  const CLAY = [0.36, 0.15, 0.08], TIN = [0.5, 0.48, 0.42];
  for (const [x, z, s, c, g] of [[2.6, 7.25, 1.15, CLAY, keladi(4)], [2.62, 8.95, 0.9, TIN, pandan(7, 0.7)], [-0.92, 8.95, 1, CLAY, keladi(9)]]) {
    pot(x, 0, z, s, c);
    green(g, x, 0.24 * s, z, r() * 6, 0.62 * s);
  }
  for (const [x, z, s, i] of [[-0.75, 11.05, 1.2, 0], [-1.4, 10.3, 1, 1], [3.3, 9.75, 1.1, 0], [3.55, 7.3, 1.3, 1], [-1.75, 7.35, 1.3, 0], [-2.2, 7.5, 1, 1]]) {
    pot(x, LOW, z, s, i ? TIN : CLAY);
    green(i ? pandan(20 + x, 0.8) : keladi(30 + x), x, LOW + 0.24 * s, z, r() * 6, 0.75 * s);
  }
  for (const { geo } of chair) add("plain", geo, [-0.72, 0, 7.42], [0.6, 0.62, 0.6], 0.5, 0.94);
  for (const [x, z, a] of [[1.85, 7.08, 0.1], [2, 7.1, -0.06]]) box("plain", [x - 0.05, 0, z], [x + 0.05, 0.045, z + 0.26], [0.08, 0.1, 0.16]);

  lathe([2.45, LOW, 10.85], [[0, 0], [0.16, 0], [0.27, 0.2], [0.3, 0.42], [0.22, 0.62], [0.19, 0.66], [0.23, 0.7], [0.2, 0.7], [0.17, 0.6], [0, 0.58]], [0.3, 0.16, 0.08], 26);
  lathe([2.45, LOW + 0.7, 10.85], [[0, 0.02], [0.24, 0.02], [0.24, 0], [0, 0]], TEAK);
  lathe([2.4, LOW + 0.72, 10.82], [[0, 0], [0.05, 0.01], [0.065, 0.06], [0.055, 0.06], [0, 0.02]], [0.2, 0.11, 0.05]);
  pipe([2.56, LOW + 0.78, 10.9], 0.01, 0.01, 0.3, TEAK, { rz: PI / 2 - 0.15, ry: -0.4 });

  {
    const g = new THREE.PlaneGeometry(1, 1, 30, 18), Q = g.attributes.position, along = (t) => 0.62 + 0.4 * Math.exp(-(((t + 0.55) / 0.16) ** 2)) + 0.16 * Math.exp(-(((t - 0.35) / 0.42) ** 2));
    for (let i = 0; i < Q.count; i++) {
      const t = Q.getX(i) * 2, v = Q.getY(i) * PI * 1.02, end = max(0, abs(t) - 0.82) / 0.18, wide = 0.27 + 0.13 * Math.exp(-(((t + 0.55) / 0.13) ** 2)), h = along(t) * (1 - 0.7 * end ** 2), fold = 0.018 * sin(t * 34 + v * 3) * abs(sin(v));
      Q.setXYZ(i, 4.58 + sin(v) * (wide + fold) * (1 + 0.05 * (1 - cos(v))), LOW + 0.13 + (h + 0.02) * max(0, cos(v)) ** 0.55 + fold, 8.65 + t * 0.92);
    }
    g.computeVertexNormals();
    bins.plain.gb.add(g, M0, { tint: [0.13, 0.18, 0.24] });
    for (const z of [8.02, 9.27]) {
      add("plain", new THREE.TorusGeometry(0.25, 0.045, 8, 22), [4.58, LOW + 0.29, z], [0.02, 0.02, 0.02], PI / 2);
      pipe([4.58, LOW + 0.29, z], 0.05, 0.05, 0.09, [0.5, 0.5, 0.5], { rz: PI / 2 });
      for (let i = 0; i < 6; i++) add("plain", new THREE.BoxGeometry(0.008, 0.48, 0.008), [4.58, LOW + 0.29, z], [0.5, 0.5, 0.5], 0, 1, i * PI / 6);
    }
  }
  for (const z of [13.5, 14.2]) for (const x of [-4.45, -2.8]) box("wood", [x, LOW, z], [x + 0.07, LOW + 0.42, z + 0.07], DARK);
  for (let i = 0; i < 5; i++) box("wood", [-4.6, LOW + 0.42, 13.5 + i * 0.16], [-2.6, LOW + 0.45, 13.64 + i * 0.16], TEAK.map((v) => v * (0.8 + r() * 0.4)));

  const [a0, b0, c0, d0] = YARD, W = [0.55, 0.53, 0.46], gate = [0, 1.5];
  const fence = (axis, c, from, to) => {
    const at = (p, q, u, v, w) => axis === "x" ? [[p, u, c - w], [q, v, c + w]] : [[c - w, u, p], [c + w, v, q]];
    for (const y of [0.24, 0.74]) box("wood", ...at(from, to, LOW + y, LOW + y + 0.06, 0.02), W);
    for (let q = from; q < to + 0.1; q += (to - from) / round((to - from) / 2)) box("wood", ...at(q - 0.05, q + 0.05, LOW, LOW + 1.12, 0.05), W);
    const n = round((to - from) / 0.15);
    for (let i = 0; i < n; i++) {
      const q = from + (i + 0.5) * (to - from) / n, h = 0.94 + r() * 0.03;
      if (r() < 0.02) continue;
      const [p, e] = at(q - 0.038, q + 0.038, LOW + 0.06, LOW + h, 0.009);
      p[axis === "x" ? 2 : 0] += 0.03;
      e[axis === "x" ? 2 : 0] += 0.03;
      box("wood", p, e, W.map((v) => v * (0.78 + r() * 0.3)));
    }
  };
  fence("x", d0, a0, gate[0] - 0.16);
  fence("x", d0, gate[1] + 0.16, c0);
  fence("z", a0, b0, d0);
  fence("z", c0, b0, d0);
  fence("x", b0, a0, X0);
  fence("x", b0, X1, c0);
  for (const x of [gate[0] - 0.12, gate[1] + 0.12]) {
    box("plain", [x - 0.13, LOW, d0 - 0.13], [x + 0.13, LOW + 1.4, d0 + 0.13], [0.48, 0.46, 0.4]);
    box("plain", [x - 0.17, LOW + 1.4, d0 - 0.17], [x + 0.17, LOW + 1.47, d0 + 0.17], [0.48, 0.46, 0.4]);
  }
  const IRON = [0.1, 0.17, 0.14];
  const leaves = [[gate[0] + 0.03, 0.73, gate[0]], [0.77, gate[1] - 0.03, gate[1]]].map(([x, e, hinge]) => {
    const keep = bins.plain.gb, o = new THREE.Group(), gb = bins.plain.gb = new GB();
    M = mat4([-hinge, 0, -d0]);
    for (const y of [0.1, 0.62, 1.12]) box("plain", [x, LOW + y, d0 - 0.018], [e, LOW + y + 0.035, d0 + 0.018], IRON);
    for (const q of [x, e - 0.035]) box("plain", [q, LOW + 0.1, d0 - 0.02], [q + 0.035, LOW + 1.2, d0 + 0.02], IRON);
    for (let i = 1; i < 7; i++) pipe([x + (e - x) * i / 7, LOW + 0.64, d0], 0.008, 0.008, 1.06, IRON, { n: 6 });
    M = M0;
    bins.plain.gb = keep;
    show(gb.build(), bins.plain.mat, o);
    o.position.set(hinge, 0, d0);
    root.add(o);
    return o;
  });
  box("plain", [1.86, LOW + 1, d0 - 0.12], [2.14, LOW + 1.24, d0 + 0.1], [0.42, 0.06, 0.05]);
  box("plain", [1.98, LOW, d0 - 0.03], [2.02, LOW + 1, d0 + 0.01], DARK);

  const flat = (b, x0, z0, x1, z1, y, tint, size) => {
    const nx = max(1, round((x1 - x0) / size)), nz = max(1, round((z1 - z0) / size)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz), U = g.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * (x1 - x0) / 2.6, U.getY(i) * (z1 - z0) / 2.6);
    bins[b].gb.add(g, mat4([(x0 + x1) / 2, y, (z0 + z1) / 2], 0, 1, -PI / 2), { tint });
  };
  flat("grass", -44, -40, 48, 17.5, LOW, [0.56, 0.58, 0.44], 60);
  flat("grass", -44, 21.7, 48, 52, LOW, [0.54, 0.56, 0.44], 60);
  flat("road", -44, 17.45, 48, 21.75, LOW - 0.02, [0.42, 0.43, 0.46], 60);
  for (let i = 0; i < 9; i++) box("road", [0.02 + (r() - 0.5) * 0.05, LOW - 0.05, 11.08 + i * 0.665], [1.44 + (r() - 0.5) * 0.05, LOW + 0.025, 11.7 + i * 0.665], [0.7, 0.67, 0.6].map((v) => v * (0.85 + r() * 0.3)), 1.4);

  green(dusun(3), -3.3, LOW, 12.9, 0.4, 1.12);
  green(nyiur(5, 9.5, 1.3, true), -8, LOW, 16, 0, 1);
  green(nyiur(8, 11, 1.6, true), 11.6, LOW, 15.4, 2, 1);
  green(nyiur(11, 10, 1.1, true), 1.8, LOW, 24.4, 1, 1);
  green(nyiur(3, 9, 1.4, true), 19, LOW, -4, 4, 1);
  green(dusun(4, true), 13, LOW, 24, 1, 1);
  green(dusun(7, true), -10.6, LOW, 23.6, 2, 0.9);
  green(dusun(5, true), -7.6, LOW, 1, 3, 0.8);
  green(banana(6, { fruit: true }), 9.1, LOW, 2.1, 0, 1);
  green(banana(8, { low: true }), 11.2, LOW, 4.4, 1, 1.1);
  for (let i = 0; i < 9; i++) green(shrub(50 + i, { size: 0.62, bloom: i % 3 ? "raya" : void 0, low: true }), a0 + 0.42, LOW, 1.4 + i * 1.15, i, 1.1 + r() * 0.35);
  for (let i = 0; i < 6; i++) green(shrub(70 + i, { size: 0.6, low: true }), 4.6 + i * 0.95, LOW, 16.45, i, 0.95 + r() * 0.35);
  {
    const g = new Sprout(41), bare = (x, z) => x > -0.15 && x < 1.65 && z > 10.8 || x > X0 && x < X1 && z < Z1 || x > A - 0.1 && x < B + 0.1 && z < STEPS[3] && z > 6;
    for (let i = 0; i < 7500; i++) {
      const edge = r() < 0.45, x = edge && r() < 0.5 ? (r() < 0.5 ? a0 + r() * 0.8 : c0 - r() * 0.8) : a0 + r() * (c0 - a0), z = edge ? (r() < 0.5 ? d0 - r() * 0.7 : b0 + r() * (d0 - b0)) : b0 + r() * (d0 - b0), a = r() * 7, k = 0.5 + r() * 0.8, tall = edge ? 0.2 : 0.11;
      if (!bare(x, z)) g.kite({ at: new V3(x, LOW - 0.01, z), dir: new V3(cos(a) * 0.5, 1, sin(a) * 0.5), len: tall * (0.6 + r() * 0.8), wide: 0.016 + r() * 0.014, bend: 0.6, tint: [0.06 * k, 0.1 * k, 0.022 * k], tip: [0.13 * k, 0.18 * k, 0.05 * k] });
    }
    green(g.build(), 0, 0, 0);
  }

  const post = (x, z, h) => pipe([x, LOW + h / 2, z], 0.1, 0.07, h, [0.36, 0.35, 0.33], { n: 8 });
  const [sx, sy, sz] = LAMPS[1].at;
  post(sx, 17.7, 6);
  pipe([sx, sy + 0.18, (17.7 + sz) / 2], 0.03, 0.03, sz - 17.6, [0.3, 0.3, 0.3], { rx: PI / 2 });
  box("plain", [sx - 0.11, sy + 0.05, sz - 0.3], [sx + 0.11, sy + 0.14, sz + 0.25], [0.3, 0.3, 0.32]);
  lit.add(new THREE.PlaneGeometry(0.18, 0.46), mat4([sx, sy + 0.045, sz - 0.02], 0, 1, PI / 2), { tint: [7, 8, 9] });
  for (const x of [-14, 22]) post(x, 17.7, 7);
  const wire = (p, q, drop) => {
    const pts = Array.from({ length: 9 }, (_, i) => new V3().lerpVectors(new V3(...p), new V3(...q), i / 8).add(new V3(0, -drop * 4 * (i / 8) * (1 - i / 8), 0)));
    bins.plain.gb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.011, 4), M0, { tint: [0.015, 0.015, 0.017] });
  };
  for (const y of [4.55, 4.3]) {
    wire([-14, y + 1, 17.7], [sx, y, 17.7], 0.5);
    wire([sx, y, 17.7], [22, y + 1, 17.7], 0.5);
  }
  wire([sx, 4.5, 17.7], [X1 + 0.4, 2.7, Z1 + 0.4], 0.4);
  wire([sx, 4.4, 17.7], [7.6, 3, 24.6], 0.2);

  for (const [k, hinge, x0, x1] of [[-1, F[0], 0, 0.547], [1, F[2], -0.547, 0]]) {
    const o = new THREE.Group(), gb = new GB(), keep = bins.wood.gb;
    bins.wood.gb = gb;
    box("wood", [x0, 0, 0.012], [x1, 2.1, 0.034], TEAK, 1.1);
    for (const [y, h] of [[0.12, 0.7], [0.94, 0.42]]) box("wood", [x0 + 0.08, y, 0.034], [x1 - 0.08, y + h, 0.05], [0.5, 0.29, 0.15], 1.1);
    for (let i = 0; i < 7; i++) box("wood", [x0 + 0.08, 1.47 + i * 0.075, 0.034], [x1 - 0.08, 1.51 + i * 0.075, 0.05], [0.5, 0.29, 0.15], 1.1);
    bins.wood.gb = keep;
    show(gb.build(), bins.wood.mat, o);
    doors.push({ o, k });
  }

  {
    const cloth = new THREE.PlaneGeometry(1.2, 0.6, 24, 10), Q = cloth.attributes.position, map = paint(560, 280, (g, w, h) => {
      for (let i = 0; i < 14; i++) {
        g.fillStyle = i % 2 ? "#f2efe6" : "#c4141f";
        g.fillRect(0, i * h / 14, w, h / 14);
      }
      g.fillStyle = "#10206a";
      g.fillRect(0, 0, w / 2, h * 8 / 14);
      g.fillStyle = "#f7c81a";
      g.beginPath();
      g.arc(112, 80, 56, 0, 7);
      g.fill();
      g.fillStyle = "#10206a";
      g.beginPath();
      g.arc(130, 80, 47, 0, 7);
      g.fill();
      g.fillStyle = "#f7c81a";
      g.beginPath();
      for (let i = 0; i < 28; i++) g.lineTo(176 + cos(i * PI / 14) * (i % 2 ? 17 : 42), 80 + sin(i * PI / 14) * (i % 2 ? 17 : 42));
      g.fill();
    });
    for (let i = 0; i < Q.count; i++) {
      const u = max(0, Q.getX(i) + 0.6), v = Q.getY(i);
      Q.setXYZ(i, u * 0.72, v - 0.42 * u ** 1.3, 0.09 * u * sin(u * 9 + v * 2.5));
    }
    cloth.computeVertexNormals();
    cloth.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(Q.count * 3).fill(1), 3));
    const o = show(cloth, skin({ map }));
    o.position.set(3.25, 1.98, 9.8);
    pipe([3.07, 1.68, 9.52], 0.014, 0.014, 1.5, CREAM, { rx: 0.62, ry: 0.55 });
  }

  {
    const [a, b, c, d] = GYM, top = LOW + 2.55;
    for (const x of [a + 0.15, c - 0.15]) for (const z of [b + 0.15, d - 0.15]) pipe([x, LOW + (z < 12 ? 1.1 : 1.27), z], 0.035, 0.035, z < 12 ? 2.4 : 2.7, [0.3, 0.33, 0.34]);
    for (const z of [b + 0.15, d - 0.15]) box("plain", [a, LOW + (z < 12 ? 2.28 : 2.6), z - 0.03], [c, LOW + (z < 12 ? 2.34 : 2.66), z + 0.03], [0.26, 0.28, 0.29]);
    for (let i = 0, n = 27, w = (c - a + 0.3) / n; i < n; i++) box("plain", [a - 0.15 + i * w, top - 0.01 + (i % 2) * 0.014, b - 0.15], [a - 0.15 + (i + 1) * w, top + 0.008 + (i % 2) * 0.014, d + 0.15], i % 7 === 3 ? [0.34, 0.22, 0.15] : i % 2 ? [0.44, 0.47, 0.48] : [0.36, 0.39, 0.4], 1.4, false, -0.16);
  }

  const drops = 900, D = [], S = [], under = (x, z) => x > X0 - 0.6 && x < X1 + 0.6 && z < Z1 + 0.65 || x > -1.55 && x < 3.25 && z < 9.75 || x > GYM[0] && x < GYM[2] && z > GYM[1] && z < GYM[3];
  while (D.length < drops * 6) {
    const x = -10 + r() * 24, z = -2 + r() * 24, s = r();
    if (under(x, z)) continue;
    D.push(x, 0, z, x, 1, z);
    S.push(s, s);
  }
  const fall = new THREE.BufferGeometry(), time = { value: 0 };
  fall.setAttribute("position", new THREE.Float32BufferAttribute(D, 3));
  fall.setAttribute("aSeed", new THREE.Float32BufferAttribute(S, 1));
  const rain = new THREE.LineSegments(fall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time }, vertexShader: `uniform float uT; attribute float aSeed; varying float vA; void main(){ float t=fract(aSeed*7.31-uT*(.75+aSeed*.25)); vec3 p=vec3(position.x+t*.35,${LOW.toFixed(1)}+t*8.+position.y*.24,position.z); vec3 a=p-vec3(${LAMPS[1].at.join()}), b=p-vec3(${LAMPS[0].at.join()}); vA=.03+.9/(dot(a,a)+3.)+.35/(dot(b,b)+1.); vec4 v=modelViewMatrix*vec4(p,1.); vA*=smoothstep(.5,2.,-v.z); gl_Position=projectionMatrix*v; }`, fragmentShader: "varying float vA; void main(){ gl_FragColor=vec4(vec3(.7,.82,1.)*vA,1.); }" }));
  rain.frustumCulled = false;
  root.add(rain);

  for (const { gb, mat } of Object.values(bins)) show(gb.build(), mat);
  const porch = new THREE.Mesh(bulb.build(), shine);
  root.add(new THREE.Mesh(lit.build(), shine), porch);

  const own = [], far = (...a) => own.push(layer(...a));
  far(-67, 421, 26, 11.5, 1950, paint(1024, 64, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, "rgba(60,38,34,0)");
    s.addColorStop(1, "rgba(120,72,44,.75)");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }), 0.62);
  far(-59, 150, 24, 10.4, 2014, paint(2048, 330, (g, w, h) => {
    const tones = ["255,206,140", "255,226,180", "210,228,255", "255,190,120"];
    for (const [x, top, a, n, m, c] of [[60, 190, 74, 9, 12, "#10151d"], [210, 96, 60, 7, 24, "#121822"], [286, 140, 58, 7, 19, "#0f141c"], [470, 60, 52, 6, 30, "#141b26"], [620, 180, 120, 13, 13, "#10151c"], [800, 118, 70, 8, 22, "#121923"], [884, 90, 50, 6, 26, "#0f151d"], [1060, 30, 62, 7, 34, "#151d29"], [1210, 150, 84, 10, 17, "#10161e"], [1400, 80, 54, 6, 28, "#131a25"], [1468, 124, 60, 7, 21, "#0f141c"], [1640, 170, 130, 14, 14, "#11161d"], [1850, 104, 66, 8, 24, "#121822"]]) {
      g.fillStyle = c;
      g.fillRect(x, top, a, h - top);
      windows(g, x + 2, top + 6, a - 4, h - top - 6, n, m, 0.36, tones);
      if (top < 110) {
        g.fillStyle = c;
        g.fillRect(x + a / 2 - 2, top - 20, 4, 20);
        glow(g, x + a / 2, top - 20, 8, "255,60,50", 1);
      }
    }
  }), 1.15, { x: 182 });
  let street = null;
  const lane = () => {
    if (street) return street;
    street = new THREE.Group();
    for (const o of Object.values(bins)) o.gb = new GB();
    Object.assign(lit, new GB());
    const boards = buildLane({ box, pipe, lathe, slope, house, fence, flat, pane, light, green, wire, add, paint, r, lit });
    for (const { gb, mat } of Object.values(bins)) if (gb.p.length) show(gb.build(), mat, street);
    street.add(new THREE.Mesh(lit.build(), shine), ...boards);
    root.add(street);
    return street;
  };
  return { lane, leaves, drift: rain, gym: equipment(root, skin), porch, root, doors, rain: time, fall(k) {
    rain.visible = k > 0.02;
    fall.setDrawRange(0, round(drops * k) * 2);
  }, own };
}
