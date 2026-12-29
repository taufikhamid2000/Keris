import * as THREE from "three";
import { photo } from "./load.js";
import { ground, road, ss as step, trail } from "./map.js";
export { EDGE, PATHS, ground, inland, trail } from "./map.js";
const { min } = Math;

export const EARTH = { uEarth: { value: null }, uEarthN: { value: null }, uEarthOn: { value: 0 } };
let coming = null;
const load = () => coming ??= Promise.all([photo("assets/day1/earth.webp"), photo("assets/day1/earth_n.webp")]).then((t) => {
  t[0].colorSpace = THREE.SRGBColorSpace;
  for (const o of t) Object.assign(o, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  [EARTH.uEarth.value, EARTH.uEarthN.value] = t;
  EARTH.uEarthOn.value = 1;
}).catch(() => coming = null);

export const EDGY = `vec4 a=textureLod(uNoise,p*.045,LOD), b=textureLod(uNoise,p*.21+.3,LOD), c=textureLod(uNoise,mat2(.8,.6,-.6,.8)*p*.83+b.xy*.1,LOD); float edge=(a.r-.5)*.5+(b.g-.5)*.6+(c.r-.5)*.35;`;
const LAND = `{
  mat2 R=mat2(.8,.6,-.6,.8); vec2 p=vWPos.xz; float y=vWPos.y; ${EDGY.replace(/textureLod\(([^;]*?),LOD\)/g, "texture2D($1)")}
  float dist=length(vWPos-cameraPosition), wide=smoothstep(38.,130.,dist); if(wide>0.){ a=mix(a,texture2D(uNoise,p*.0043+.1),wide*.8); b=mix(b,texture2D(uNoise,R*p*.0171+.4),wide*.85); edge=(a.r-.5)*.5+(b.g-.5)*.6+(c.r-.5)*.35; }
  vec4 e=mix(texture2D(uNoise,R*p*2.3),texture2D(uNoise,R*R*p*3.6+.37),.5); float near=1.-smoothstep(9.,22.,dist);
  vec3 mossC=texture2D(uMossT,p*.42+b.xy*.12).rgb, mossF=texture2D(uMossT,R*p*1.7).rgb;
  float path=vColor.r, grass=smoothstep(.36,.62,vColor.g+edge-path*.5);
  vec3 earth=mix(vec3(.040,.030,.022),vec3(.115,.082,.056),clamp(b.r*.45+c.g*.45+e.r*.25,0.,1.))*(.7+.6*e.g);
  vec2 qa=R*p*.37+b.xy*.05, qb=p.yx*.61+.4; float qm=smoothstep(.38,.62,a.g+.35*(b.r-.5)); vec2 pn=vec2(0.);
  if(uEarthOn>.5){ vec3 na=texture2D(uEarthN,qa).xyz*2.-1., nb=texture2D(uEarthN,qb).xyz*2.-1.; earth=mix(texture2D(uEarth,qa).rgb,texture2D(uEarth,qb).rgb,qm)*mix(vec3(.18,.235,.32),vec3(.40,.53,.72),uClear)*(.62+.76*b.r)*(.8+.4*e.g); pn=mix(vec2(na.x,-na.y)*R,vec2(-nb.y,nb.x),qm); }
  float wood=clamp(vColor.b*10.,0.,1.)*step(vColor.b,.12); if(wood>0.) earth*=mix(vec3(1.),vec3(.44,.37,.30)*(.7+.6*c.g),wood);
  vec3 green=mix((mossC*.6+mossF*.55)*vec3(.50,.40,.30)*(.3+.9*c.b*(.5+e.r)),mix(vec3(.040,.058,.014),vec3(.105,.135,.030),clamp(c.b*.6+e.r*.5,0.,1.))*(.6+.8*mossF.g*2.),.55);
  if(wood>0.) green*=mix(vec3(1.),vec3(.62,.74,.66),wood);
  float sand=1.-smoothstep(-.75,-.12,y+edge*.5); vec3 shoreC=mix(vec3(.060,.050,.040),vec3(.155,.130,.100),b.b*.5+e.r*.5)*(1.+1.1*uClear);
  float wash=1.-smoothstep(-1.38+.13*uSwell,-1.02+.17*uSwell,y+edge*.25), pud=smoothstep(.62,.69,b.g*.55+a.b*.5+path*.04-.2*uClear)*(1.-grass)*(1.-sand);
  diffuseColor.rgb=mix(mix(earth,green,grass),shoreC,sand)*mix(1.,.45,max(wash,pud*.8));
  roughnessFactor=mix(mix(.86,.95,grass),.24,max(wash*.8,pud)); roughnessFactor=mix(roughnessFactor,.5,sand*(1.-wash)*c.r);
  float crop=smoothstep(.12,.32,vColor.b), pond=smoothstep(.62,.9,vColor.b); if(crop>0.){ vec2 row=abs(fract(p*3.571)-.5); float far=smoothstep(14.,46.,dist); vec3 shoots=mix(vec3(.052,.098,.014),vec3(.115,.172,.026),c.g*.6+a.r*.4), mud=vec3(.058,.045,.030)*(.7+.6*c.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(mud,shoots,.32+.5*far),mix(mud*.42,shoots*.8,.22+.2*far),pond),crop); roughnessFactor=mix(roughnessFactor,mix(.9,.06,pond),crop); pud=max(pud,pond); }
  float h0=c.r*.6+e.r*.4; vec2 g=vec2(texture2D(uNoise,mat2(.8,.6,-.6,.8)*(p+vec2(.04,0.))*.83+b.xy*.1).r*.6+mix(texture2D(uNoise,R*(p+vec2(.04,0.))*2.3),texture2D(uNoise,R*R*(p+vec2(.04,0.))*3.6+.37),.5).r*.4-h0, texture2D(uNoise,mat2(.8,.6,-.6,.8)*(p+vec2(0.,.04))*.83+b.xy*.1).r*.6+mix(texture2D(uNoise,R*(p+vec2(0.,.04))*2.3),texture2D(uNoise,R*R*(p+vec2(0.,.04))*3.6+.37),.5).r*.4-h0);
  g=g*(1.8+1.6*grass)-pn*.62*(1.-grass*.6)*(1.-sand)*uEarthOn;
  normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*(1.-pud*.92)*(1.-wash*.6)*(.3+.7*near)*(1.-.62*uDusk));
}`;

export function soil(patch) {
  load();
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true }), "ground"), f = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    f(sh);
    Object.assign(sh.uniforms, EARTH);
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform sampler2D uEarth, uEarthN; uniform float uEarthOn, uSwell, uDusk;\nvoid main() {").replace("reflW=0., cav=1.;\n", (m) => m + LAND);
  };
  return mat;
}
export function landscape(patch) {
  const x0 = -44, x1 = 22, z0 = -76, z1 = -14, s = 0.75, nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s);
  const pos = [], col = [], uv = [], at = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * s, z = z0 + j * s, d = min(trail(x, z), x < -19 ? road(x, z) + 1 : 99);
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
  return { geo, mat: soil(patch), map: { x0, z0, w: x1 - x0, h: z1 - z0, nx: nx + 1, nz: nz + 1, at: (i) => [pos[i * 3 + 1], col[i * 3], col[i * 3 + 1]], where: (i) => [pos[i * 3], pos[i * 3 + 2]] } };
}
