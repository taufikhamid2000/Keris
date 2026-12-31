import { GB, mat4 } from "./kit.js";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { file, picture, unzip } from "./load.js";
import { acting } from "./poses.js";
import { patch } from "./shading.js";
import { mix, ss } from "./sums.js";
const { min, max, cos, sin, PI } = Math;
const shared = new Map(), models = new Map(), crowd = [];
const model = (dir) => {
  if (!models.has(dir)) models.set(dir, file(dir + "hero.glb.gz").then(unzip).then((b) => new GLTFLoader().parseAsync(b, "")));
  return models.get(dir);
}, copy = (from) => {
  const to = clone(from), was = [], one = new Map();
  from.traverse((m) => m.isSkinnedMesh && was.push(m.skeleton));
  to.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const k = was.shift();
    if (one.has(k)) m.bind(one.get(k), m.bindMatrix);
    else one.set(k, m.skeleton);
  });
  return to;
};
const HS_GLSL = (
  
  `uniform highp sampler2D uHsT; uniform mat4 uHsM; uniform vec4 uHsL;
float heroShade(){ vec3 N=normalize(cross(dFdx(vWPos),dFdy(vWPos))), L=uHsL.xyz-vWPos; N*=sign(dot(N,L)); vec4 h=uHsM*vec4(vWPos+N*.008+normalize(L)*.006,1.); vec3 q=h.xyz/h.w*.5+.5; float j=ign(gl_FragCoord.xy)*6.283, s=0.;
  for(int i=0;i<10;i++){ float a=j+float(i)*2.4; s+=step(q.z,textureLod(uHsT,q.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.5)*.1)*.0036,0.).r); } return mix(1.,s*.1,uHsL.w); }
`
);
function ownShadow(m, HS) {
  const f = m.onBeforeCompile, k = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    f(s, r);
    Object.assign(s.uniforms, HS);
    const C = THREE.ShaderChunk.lights_fragment_begin, a = "getPointLightInfo( pointLight, geometryPosition, directLight );";
    if (!C.includes(a)) console.error("hero shadow not applied");
    s.fragmentShader = s.fragmentShader.replace("void main() {", HS_GLSL + "void main() {").replace("#include <lights_fragment_begin>", "vec3 hsV=(viewMatrix*vec4(uHsL.xyz,1.)).xyz; float hsK=1.; if ( uHsL.w > 0. ) hsK=heroShade();\n" + C.replace(a, a + "\n		if ( distance( pointLight.position, hsV ) < .05 ) directLight.color *= hsK;"));
  };
  m.customProgramCacheKey = () => k.call(m) + "HS";
  return m;
}
async function loadHero(renderer, { dir: DIR = "hero/", skin = "hero/skin", bumps = 0.7 } = {}) {
  const HS = { uHsT: { value: null }, uHsM: { value: new THREE.Matrix4() }, uHsL: { value: new THREE.Vector4(0, -99, 0, 0) } };
  const tex = (f, srgb) => {
    if (shared.has(f)) return shared.get(f);
    const t = picture(f + ".webp", false);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    shared.set(f, t);
    return t;
  }, json = async (f) => JSON.parse(new TextDecoder().decode(await file(DIR + f)));
  const [g, pose, M, cc, cn, co, sc, sn, so, eye, brow] = await Promise.all([model(DIR), json("pose.json"), json("moves.json"), tex(DIR + "cloth_color", 1), tex(DIR + "cloth_normal"), tex(DIR + "cloth_orm"), tex(skin + "_color", 1), tex("hero/skin_normal"), tex(skin + "_orm"), tex("hero/eye", 1), tex("hero/brow", 1)]);
  const S = (o2) => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: THREE.DoubleSide, ...o2 }), P = (m, extra) => ownShadow(patch(m, "plain", { shade: 0.3, hero: true, extra }), HS);
  const mats = {
    cloth: P(S({ map: cc, normalMap: cn, roughnessMap: co, metalnessMap: co, aoMap: co }), `{ float fz=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),3.); reflectedLight.directDiffuse*=mix(1.,ambientOcclusion,.6)*(1.+.55*fz); reflectedLight.indirectDiffuse*=1.+1.1*fz; reflectedLight.directSpecular*=ambientOcclusion; }`),
    skin: P(S({ map: sc, normalMap: sn, roughnessMap: so, metalness: 0, side: THREE.FrontSide, vertexColors: true, normalScale: new THREE.Vector2(bumps, bumps), color: new THREE.Color(...pose.tone || [1, 1, 1]) }), `{ vec3 dd=reflectedLight.directDiffuse; float l=dot(dd,vec3(.33)); reflectedLight.directDiffuse+=dd*vec3(.30,.03,.0)*(1.-smoothstep(0.,.10,l)); }`),
    eye: P(S({ map: eye, roughness: 0.12, metalness: 0 })),
    brow: P(S({ map: brow, roughness: 0.8, metalness: 0, alphaTest: 0.35 }))
  };
  const o = copy(g.scene), meshes = [], bone = {};
  o.traverse((m) => {
    if (m.isBone) bone[m.name] = m;
    if (!m.isMesh) return;
    m.material = mats[m.material.name];
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    meshes.push(m);
  });
  const mixer = new THREE.AnimationMixer(o), acts = Object.fromEntries(g.animations.map((c2) => [c2.name, mixer.clipAction(c2)])), set = (n, w, t) => {
    const a = acts[n];
    if (!a.isRunning()) {
      a.play();
      a.paused = true;
    }
    a.setEffectiveWeight(w);
    a.time = t;
  };
  for (const [n, q] of Object.entries(pose.bones)) bone[n].quaternion.fromArray(q);
  bone.pelvis.position.fromArray(pose.pelvis);
  let tris = 0;
  for (const m of meshes) tris += m.geometry.index.count / 3;
  const group = new THREE.Group();
  group.add(o);
  const { act, ease, swim, cling } = M.walk ? acting(group, bone, pose.bones, meshes.find((m) => m.morphTargetInfluences).morphTargetInfluences, () => mixer.update(0)) : {};
  if (!M.walk) crowd.push({ group, meshes });
  let v = 0, part = 0, rest = pose.from.t - 0.7;
  const step = M.walk && { walk: M.walk.speed * M.walk.len, run: M.run.speed * M.run.len };
  const move = (speed, dt) => {
    if (!M.walk) {
      rest = (rest + dt) % M.idle.len;
      set("idle", 1, rest);
      mixer.update(0);
      return;
    }
    v += (speed - v) * min(1, dt * 9);
    if (v < 0.02 && !speed) v = 0;
    const go = min(1, (v / M.walk.speed) ** 0.6), run = ss(M.walk.speed + 0.2, M.run.speed - 0.3, v);
    if (go > 0) part = (part + v * dt / (mix(step.walk, step.run, run) * max(go, 0.25))) % 1;
    else part = 0;
    rest = (rest + dt) % M.idle.len;
    set("idle", 1 - go, rest);
    set("walk", go * (1 - run), part * M.walk.len);
    set("run", go * run, part * M.run.len);
    ease(dt);
  };
  const show = (n, p) => {
    for (const k of Object.keys(acts)) set(k, k === n ? 1 : 0, p * acts[k].getClip().duration);
    mixer.update(0);
  };
  let rt, cam, dark, lit = false;
  const c = new THREE.Vector3();
  const shade = (scene, lamps) => {
    if (!rt) {
      rt = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType) });
      cam = new THREE.PerspectiveCamera(60, 1, 0.15, 9);
      cam.layers.set(7);
      dark = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false });
      for (const m of meshes) if (m.material !== mats.brow) m.layers.enable(7);
      HS.uHsT.value = rt.depthTexture;
    }
    if (!lit) {
      lit = true;
      scene.traverse((l) => {
        if (l.isLight) l.layers.enable(7);
      });
    }
    c.copy(group.position);
    c.y += 0.88;
    let a = 0, b = 0, best = null;
    for (const l of lamps) if (l.light) {
      const k = l.power / (l.p.distanceToSquared(c) + 0.2);
      if (k > a) {
        b = a;
        a = k;
        best = l;
      } else if (k > b) b = k;
    }
    const d = best ? best.p.distanceTo(c) : 99;
    const w = d < 7 ? ss(1, 1.3, a / (b + 1e-6)) : 0;
    HS.uHsL.value.w = w;
    if (!w) return;
    HS.uHsL.value.set(best.p.x, best.p.y, best.p.z, w);
    cam.position.copy(best.p);
    cam.fov = min(150, 2 * Math.asin(min(0.96, 1.08 / d)) * 180 / PI);
    cam.near = max(0.08, d - 1.3);
    cam.far = d + 1.3;
    cam.lookAt(c);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    HS.uHsM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const om = scene.overrideMaterial;
    scene.overrideMaterial = dark;
    const due = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.shadowMap.needsUpdate = due;
    renderer.setRenderTarget(null);
    scene.overrideMaterial = om;
  };
  return { group, meshes, bone, mats, tris, clips: g.animations, mixer, acts, move, act: (name, p, edge) => edge?.limbs ? cling(edge.limbs, edge.dt) : edge?.plunge !== undefined ? swim({ kind: "plunge", t: edge.plunge }, edge.dt) : act(name, p, name === "scale" ? null : edge, v), swim, show, shade, see: meshes.filter((m) => m.material === mats.brow) };
}
export {
  crowd,
  loadHero
};

export function hairpiece(man, style, top, small) {
  const skin = man.meshes.find(m => m.name.startsWith("skin")), head = man.bone.head;
  const locks = new GB(), curl = new THREE.SphereGeometry(1, 9, 7);
  const knot = (x,y,z,w,h,d,i) => {
    const tone = (small ? .095 : .014) * (1 + .25 * Math.cos(i * 7));
    locks.add(curl, mat4([x,top+y,z],0,[w,h,d],.25), { tint: [tone,tone*.8,tone*.63] });
  };
  const back = small ? 0 : -.05, width = small ? .068 : .079;
  if (style === "curls") {
    for (let i=0;i<=22;i++) {
      const a = (i-11)*.16;
      knot(width*sin(a),-.084+.013*cos(3*a),back+.082*(1-cos(a)),.019,.032,.021,i);
      if (i%2) knot(width*.91*sin(a),-.111+.01*cos(4*a),back+.076*(1-cos(a)),.018,.021,.021,i);
    }
  } else {
    for (const side of [-1,1]) for (let i=0;i<8;i++) {
      const a = i*.19;
      knot(side*width*cos(a),-.065-i*.004,back+.077*(1-sin(a)),.017,.023,.021,i);
    }
    for (let i=0;i<7;i++) knot(.009*(i%2 ? 1 : -1),-.089-i*.018,back-.016-.012*sin(i*.51),.032-i*.002,.027,.028,i);
  }
  const g = locks.build();
  g.applyMatrix4(skin.bindMatrix).applyMatrix4(skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head)]);
  const o = new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94}),"plain",{shade:.3}));
  o.name = style;
  o.castShadow = o.receiveShadow = true;
  head.add(o);
  return o;
}
