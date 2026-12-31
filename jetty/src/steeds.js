import { GB, mat4 } from "./kit.js";
import * as THREE from "three";
import { unzip } from "./load.js";
import { patch } from "./shading.js";
const { min, max, sqrt, hypot } = Math, DIR = "assets/ride1/";

function cracks(n = 256, cells = 22) {
  const d = new Uint8Array(n * n * 4), P = [];
  let s = 7;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < cells * cells; i++) P.push([r(), r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * cells, v = y / n * cells, a = Math.floor(u), b = Math.floor(v);
    let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const p = P[(b + j + cells) % cells * cells + (a + i + cells) % cells], q = hypot(a + i + p[0] - u, b + j + p[1] - v);
      if (q < f1) f2 = f1, f1 = q, id = p[2];
      else if (q < f2) f2 = q;
    }
    d.set([min(255, sqrt(min(1, (f2 - f1) * 2.2)) * 255), id * 255, max(0, 1 - f1) * 255, 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const PARS = `varying vec3 vR, vRN; varying vec4 vFx; varying vec2 vQ; uniform sampler2D uCrack; uniform float uBig; uniform vec4 uDye;
vec4 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z; }
float hide(vec3 p, vec3 w){
  float n=tri(uNoise,p*.9,w).r, m=tri(uNoise,p*2.7+.4,w).g, big=tri(uCrack,p*vec3(.42,.7,.42)+n*.05,w).r, fine=tri(uCrack,p*1.7+m*.05,w).r;
  float ring=smoothstep(1.86,2.02,p.z)*smoothstep(2.35,2.0,p.y), band=1.-pow(abs(sin(p.y*46.+n*5.+p.x*3.)),.35);
  float leg=smoothstep(1.5,1.1,p.y)*(1.-ring), fold=1.-pow(abs(sin(p.y*20.+n*9.+m*2.)),.3);
  return mix(big*.0055,big*.002,ring)+fine*.0022*(1.-.4*ring)+m*.004-band*ring*.0075-fold*leg*.006*smoothstep(.45,.6,n);
}
vec4 songket(vec2 q, float e, out float gold){
  float k=uBig; vec2 g=q/(.075*k), c=fract(g)-.5; vec2 id=floor(g); if(mod(id.x+id.y,2.)>.5) c=vec2(9.); float r=length(c), a=atan(c.y,c.x);
  float w=fwidth(e)+.0015, line=smoothstep(w,0.,abs(e-.009*k)-.004*k)+smoothstep(w,0.,abs(e-.062*k)-.0035*k)+smoothstep(w,0.,abs(e-.071*k)-.0015*k);
  float t=fract((q.x*.0+vR.z+vR.y*step(.5,abs(vRN.z)))/(.036*k)), saw=step(abs(t-.5)*2.,1.-(e-.016*k)/(.04*k))*step(.016*k,e)*step(e,.056*k);
  float flower=smoothstep(.06,.0,r-.24-.09*cos(a*8.))*step(.085*k,e);
  gold=clamp(line+saw*.85+flower*.9,0.,1.); return vec4(0.);
}
`;
const LOOK = `cav=1.;
{ vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; float K=vFx.w*255.; roughnessFactor=vFx.y; metalnessFactor=vFx.z; vec4 n1=tri(uNoise,vR*1.3,w), n2=tri(uNoise,vR*6.,w);
  if(K<.5){ vec4 h=tri(uNoise,vR*vec3(9.,2.2,5.),w); float s=h.r*.6+h.g*.4; diffuseColor.rgb*=mix(.72,1.28,s)*mix(.8,1.18,n1.g); roughnessFactor=mix(.40,.62,s); }
  else if(K<1.5){ vec3 dx=dFdx(vR), dy=dFdy(vR); float h=hide(vR,w), hx=hide(vR+dx,w)-h, hy=hide(vR+dy,w)-h; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; float near=1.-smoothstep(7.,20.,length(vViewPosition));
    normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*near*1.7); float cr=tri(uCrack,vR*1.7,w).r; diffuseColor.rgb*=mix(.62,1.12,smoothstep(.0,.7,cr))*mix(.72,1.25,n1.r)*mix(.9,1.1,n2.g); roughnessFactor=mix(.62,.86,n1.b); }
  else if(K<2.5){ diffuseColor.rgb=mix(diffuseColor.rgb,uDye.rgb,uDye.w); float gold; songket(vec2(vQ.x,vR.z),vQ.y,gold); vec2 q=vec2(vQ.x,vR.z)*620.; float far=smoothstep(1.2,.3,max(fwidth(q.x),fwidth(q.y))); float weave=mix(1.,.72+.4*sin(q.x)*sin(q.y),far);
    diffuseColor.rgb=mix(diffuseColor.rgb*mix(.7,1.2,n1.g),vec3(.62,.36,.10),gold)*weave; metalnessFactor=gold*.75; roughnessFactor=mix(.86,.42,gold); }
  else if(K<3.5){ diffuseColor.rgb*=mix(.75,1.2,n2.r); roughnessFactor=clamp(roughnessFactor*mix(.8,1.25,n1.g),.04,1.); }
  else if(K<4.5){ diffuseColor.rgb*=.7+.6*fract(vQ.x*3.+n2.r*2.); }
  else { float c=tri(uCrack,vR*3.4,w).r, r=smoothstep(.12,.4,c); vec3 dx=dFdx(vR), dy=dFdy(vR); float hx=tri(uCrack,(vR+dx)*3.4,w).r-c, hy=tri(uCrack,(vR+dy)*3.4,w).r-c; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*.006);
    diffuseColor.rgb=mix(vec3(.12,.02,.012),diffuseColor.rgb,r)*mix(.7,1.15,n1.g); metalnessFactor*=r; }
}
`;
const EXTRA = `{ float o=vFx.x, f=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.), soft=step(vFx.w*255.,.5)*.8+step(3.5,vFx.w*255.)*step(vFx.w*255.,4.5)*.5; reflectedLight.indirectDiffuse*=o*(1.+f*soft); reflectedLight.indirectSpecular*=o; reflectedLight.directDiffuse*=mix(1.,o,.65)*(1.+.5*f*soft); reflectedLight.directSpecular*=o; }`;

let crack = null;
export const mist = { value: 1 };
export function hideMaterial(big) {
  crack ??= cracks();
  const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }), "plain", { shade: 0.32, extra: EXTRA }), base = m.onBeforeCompile;
  m.dye = { value: new THREE.Vector4(0, 0, 0, 0) };
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, { uFogK: mist, uCrack: { value: crack }, uBig: { value: big }, uDye: m.dye });
    s.vertexShader = s.vertexShader.replace("void main() {", "attribute vec4 fx; varying vec3 vR, vRN; varying vec4 vFx; varying vec2 vQ;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=position; vRN=normal; vFx=fx; vQ=uv;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", PARS + "void main() {").replace("cav=1.;\n", LOOK);
  };
  m.customProgramCacheKey = () => "steed";
  return m;
}

export async function loadSteed(name, big) {
  const r = await fetch(`${DIR}${name}.bin.gz`);
  if (!r.ok || r.headers.get("content-type")?.includes("text/html")) throw new Error("missing " + name);
  const b = await unzip(await r.arrayBuffer());
  return makeSteed(b, big);
}

export function makeSteed(b, big) {
  const size = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, size))), { n } = h;
  let at = 4 + size;
  const take = (T, k) => {
    const a = new T(b, at, k);
    at += a.byteLength + 3 & ~3;
    return a;
  };
  const idx = take(h.wide ? Uint32Array : Uint16Array, h.i), q = take(Uint16Array, n * 3), u = take(Uint16Array, n * 2), nor = take(Int8Array, n * 3), c = take(Uint8Array, n * 3), fx = take(Uint8Array, n * 4), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * h.big, col[i] = (c[i] / 255) ** 2;
  for (let i = 0; i < n * 2; i++) uv[i] = u[i] / 65535 * 8 - 4;
  const g = new THREE.BufferGeometry(), set = (k, a, s, unit) => g.setAttribute(k, new THREE.BufferAttribute(a, s, unit));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  set("position", pos, 3);
  set("normal", nor, 3, true);
  set("uv", uv, 2);
  set("color", col, 3);
  set("fx", fx, 4, true);
  set("skinIndex", si, 4);
  set("skinWeight", sw, 4, true);
  const bone = {}, group = new THREE.Group();
  for (const [k, p, x, y, z] of h.bones) {
    const o = bone[k] = new THREE.Bone();
    o.name = k;
    o.rest = new THREE.Vector3(x, y, z);
    o.position.copy(o.rest);
    if (p) o.position.sub(bone[p].rest), bone[p].add(o);
    o.home = o.position.clone();
  }
  const mesh = new THREE.SkinnedMesh(g, hideMaterial(big));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  group.add(bone.root, mesh);
  group.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(Object.values(bone)), new THREE.Matrix4());
  return { saddle: saddlery(bone.spine, h.marks.seat, big), dye: (c) => mesh.material.dye.value.set(...c ?? [0, 0, 0], +!!c), group, mesh, bone, marks: h.marks, legs: h.legs };
}

function saddlery(spine, seat, big) {
  const styles = new Map();
  return (style) => {
    for (const [key,mesh] of styles) mesh.visible = key === style;
    if (!style || styles.has(style)) return;
    const gb = new GB(), hide = [.15,.048,.018], piping = [.6,.31,.076];
    const width = big > 1 ? .56 : .263, depth = big > 1 ? .45 : .32;
    const high = style === "high";
    for (const s of [-1,1]) {
      const z = depth*s, rise = high ? (s<0 ? .24 : .15) : .077;
      const curve = new THREE.CatmullRomCurve3([-1,-.6,0,.6,1].map(k =>
        new THREE.Vector3(k*width, rise-(rise+.075)*k*k, z*(1-.32*k*k))));
      const pad = new THREE.TubeGeometry(curve,18,high ? .061 : .075,10,false);
      gb.add(pad,mat4([0,0,0]),{tint:hide});
      gb.add(new THREE.TubeGeometry(curve,18,.012,6,false),mat4([0,high ? .058 : .071,0]),{tint:piping});
      for (const t of [0,1]) gb.add(new THREE.SphereGeometry(.078,10,8),mat4(curve.getPoint(t).toArray()),{tint:hide});
      if (high) gb.add(new THREE.SphereGeometry(1,16,10),mat4([0,rise*.35,z],0,[width*.91,rise*.77,.046]),{tint:hide});
    }
    const mesh = new THREE.Mesh(gb.build(),patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}),"plain",{shade:.3}));
    mesh.name = style;
    mesh.position.fromArray(seat).sub(spine.rest);
    mesh.castShadow = mesh.receiveShadow = true;
    spine.add(mesh);
    styles.set(style,mesh);
  };
}
