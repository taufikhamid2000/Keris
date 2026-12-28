import * as THREE from "three";
import { photo } from "./load.js";
const { sin, cos, min, max, hypot, exp } = Math, WATER = -1.45;
const step = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const RIGHT = [[-20, 2.6], [-33, 2.4], [-36, 3.9], [-42, 7.4], [-48, 11], [-54, 13], [-80, 14]];
const soft = (a, b, k) => {
  const h = max(k - Math.abs(a - b), 0) / k;
  return min(a, b) - h * h * k / 4;
};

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
  const front = -24.9 - z + 0.5 * sin(x * 0.42) + 0.35 * sin(x * 0.93 + 1) - 1.4 * step(-3, -9, x) * step(-26, -14, x);
  return soft(front, (right - x) * 0.9, 3);
}
export function ground(x, z) {
  const d = inland(x, z), beach = max(-5, soft(WATER + d * 0.38, 0.05, 0.5));
  if (d < 0) return beach;
  const bump = 0.09 * sin(x * 0.55 + 1) * cos(z * 0.47) + 0.06 * sin(x * 0.21 - z * 0.33);
  return beach + step(3.5, 8, d) * (0.12 + bump * (0.35 + 0.65 * step(0.6, 2.4, trail(x, z)))) + 0.5 * step(-56, -66, z) + 0.4 * step(-26, -34, x);
}

export const EARTH = { uEarth: { value: null }, uEarthN: { value: null }, uEarthOn: { value: 0 } };
let soil = null;
const load = () => soil ??= Promise.all([photo("assets/day1/earth.webp"), photo("assets/day1/earth_n.webp")]).then((t) => {
  t[0].colorSpace = THREE.SRGBColorSpace;
  for (const o of t) Object.assign(o, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  [EARTH.uEarth.value, EARTH.uEarthN.value] = t;
  EARTH.uEarthOn.value = 1;
}).catch(() => soil = null);

export const EDGY = `vec4 a=textureLod(uNoise,p*.045,LOD), b=textureLod(uNoise,p*.21+.3,LOD), c=textureLod(uNoise,mat2(.8,.6,-.6,.8)*p*.83+b.xy*.1,LOD); float edge=(a.r-.5)*.5+(b.g-.5)*.6+(c.r-.5)*.35;`;
const LAND = `{
  mat2 R=mat2(.8,.6,-.6,.8); vec2 p=vWPos.xz; float y=vWPos.y; ${EDGY.replace(/textureLod\(([^;]*?),LOD\)/g, "texture2D($1)")}
  vec4 e=mix(texture2D(uNoise,R*p*2.3),texture2D(uNoise,R*R*p*3.6+.37),.5); float near=1.-smoothstep(9.,22.,length(vWPos-cameraPosition));
  vec3 mossC=texture2D(uMossT,p*.42+b.xy*.12).rgb, mossF=texture2D(uMossT,R*p*1.7).rgb;
  float path=vColor.r, grass=smoothstep(.36,.62,vColor.g+edge-path*.5);
  vec3 earth=mix(vec3(.040,.030,.022),vec3(.115,.082,.056),clamp(b.r*.45+c.g*.45+e.r*.25,0.,1.))*(.7+.6*e.g);
  vec2 qa=R*p*.37+b.xy*.05, qb=p.yx*.61+.4; float qm=smoothstep(.38,.62,a.g+.35*(b.r-.5)); vec2 pn=vec2(0.);
  if(uEarthOn>.5){ vec3 na=texture2D(uEarthN,qa).xyz*2.-1., nb=texture2D(uEarthN,qb).xyz*2.-1.; earth=mix(texture2D(uEarth,qa).rgb,texture2D(uEarth,qb).rgb,qm)*mix(vec3(.18,.235,.32),vec3(.40,.53,.72),uClear)*(.62+.76*b.r)*(.8+.4*e.g); pn=mix(vec2(na.x,-na.y)*R,vec2(-nb.y,nb.x),qm); }
  vec3 green=mix((mossC*.6+mossF*.55)*vec3(.50,.40,.30)*(.3+.9*c.b*(.5+e.r)),mix(vec3(.040,.058,.014),vec3(.105,.135,.030),clamp(c.b*.6+e.r*.5,0.,1.))*(.6+.8*mossF.g*2.),.55);
  float sand=1.-smoothstep(-.75,-.12,y+edge*.5); vec3 shoreC=mix(vec3(.060,.050,.040),vec3(.155,.130,.100),b.b*.5+e.r*.5)*(1.+1.1*uClear);
  float wash=1.-smoothstep(-1.38,-1.02,y+edge*.25), pud=smoothstep(.62,.69,b.g*.55+a.b*.5+path*.04-.085*uClear)*(1.-grass)*(1.-sand);
  diffuseColor.rgb=mix(mix(earth,green,grass),shoreC,sand)*mix(1.,.45,max(wash,pud*.8));
  roughnessFactor=mix(mix(.86,.95,grass),.24,max(wash*.8,pud)); roughnessFactor=mix(roughnessFactor,.5,sand*(1.-wash)*c.r);
  float h0=c.r*.6+e.r*.4; vec2 g=vec2(texture2D(uNoise,mat2(.8,.6,-.6,.8)*(p+vec2(.04,0.))*.83+b.xy*.1).r*.6+mix(texture2D(uNoise,R*(p+vec2(.04,0.))*2.3),texture2D(uNoise,R*R*(p+vec2(.04,0.))*3.6+.37),.5).r*.4-h0, texture2D(uNoise,mat2(.8,.6,-.6,.8)*(p+vec2(0.,.04))*.83+b.xy*.1).r*.6+mix(texture2D(uNoise,R*(p+vec2(0.,.04))*2.3),texture2D(uNoise,R*R*(p+vec2(0.,.04))*3.6+.37),.5).r*.4-h0);
  g=g*(1.8+1.6*grass)-pn*.62*(1.-grass*.6)*(1.-sand)*uEarthOn;
  normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*(1.-pud*.92)*(1.-wash*.6)*(.3+.7*near));
}`;

export function landscape(patch) {
  load();
  const x0 = -44, x1 = 22, z0 = -76, z1 = -14, s = 0.75, nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s);
  const pos = [], col = [], uv = [], at = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * s, z = z0 + j * s, d = trail(x, z);
    pos.push(x, ground(x, z), z);
    uv.push(x, z);
    col.push(1 - step(0.5, 1.5, d), 0.18 + 0.5 * step(0.9, 2.6, d), 0);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    if (min(...[a, a + 1, b, b + 1].map((k) => -pos[k * 3 + 1])) < 4.95) at.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(at);
  geo.computeVertexNormals();
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true }), "ground"), f = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    f(sh);
    Object.assign(sh.uniforms, EARTH);
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform sampler2D uEarth, uEarthN; uniform float uEarthOn;\nvoid main() {").replace("reflW=0., cav=1.;\n", (m) => m + LAND);
  };
  return { geo, mat, map: { x0, z0, w: x1 - x0, h: z1 - z0, nx: nx + 1, nz: nz + 1, at: (i) => [pos[i * 3 + 1], col[i * 3], col[i * 3 + 1]], where: (i) => [pos[i * 3], pos[i * 3 + 2]] } };
}
