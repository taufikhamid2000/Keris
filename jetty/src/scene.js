import * as THREE from "three";
import { P } from "./profile.js";
import { noiseTex, waterNormals, rng } from "./noise.js";
import { DUSK, RIDGES, G, patch, Mirror, COMMON, NL } from "./shading.js";
import { GB, Pier, SACKS, flatten, mat4, rope, sag, wrap, coil, thatch, sack, litter, palm, COL } from "./kit.js";
import { gangway } from "./ship.js";
import { trunk, wedge } from "./shapes.js";
import { light, model, pause, pictures, surface } from "./load.js";
const V3 = THREE.Vector3, PI = Math.PI, WATER = -1.45, LIT = 8, SHADED = 3;
const GLASS = { shade: 1, vertPars: "varying vec3 vLocal; varying vec4 vFl;", vert: "vLocal=position; vFl=vec4((modelMatrix*instanceMatrix*vec4(0.,.125,0.,1.)).xyz,length(instanceMatrix[1].xyz));", fragPars: "varying vec3 vLocal; varying vec4 vFl;", extra: `{ float ph=vFl.x*1.7+vFl.z, fl=.92+.08*sin(uTime*9.+ph)*sin(uTime*5.3+ph*2.); vec3 rd=normalize(vWPos-cameraPosition), q=vFl.xyz-cameraPosition; q-=rd*dot(q,rd); q/=vFl.w; vec3 c=vec3(q.x,q.y*(q.y>0.?1.15:.62),q.z); float d2=dot(c,c); vec4 n=texture2D(uNoise,vec2(vLocal.x+vLocal.z,vLocal.y*.55)*2.1+vFl.x), m=texture2D(uNoise,vec2((vLocal.x+vLocal.z)*9.,vLocal.y*1.3)); float dirt=mix(.30,1.18,smoothstep(.2,.75,n.r))*(.74+.42*m.g)*(.55+.45*smoothstep(.02,.09,vLocal.y)); totalEmissiveRadiance+=(vec3(.74,.215,.020)+vec3(3.7,1.35,.17)*exp(-d2*88.)+vec3(13.,6.6,1.5)*exp(-d2*820.))*dirt*fl*uWick; }` };
const LAMPS = [];
const WORLD = { floors: [{ x0: -1.2, x1: 1.2, z0: -28.9, z1: 20.2, y: 0 }, { x0: 1, x1: 3.72, z0: -6.3, z1: 1.5, y: 0 }, { x0: -4.2, x1: -1.1, z0: -3.9, z1: 1, y: 0.135 }], circles: COL.circles, boxes: COL.boxes, roofs: [] };
async function buildScene(renderer, warm) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 1, 2);
  const pbr = (id) => {
    const arm = surface(id, "arm");
    return new THREE.MeshStandardMaterial({ map: surface(id, "Diffuse", true), normalMap: surface(id, "nor_gl"), roughnessMap: arm, metalnessMap: arm, aoMap: arm, roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
  };
  const ids = ["modular_wooden_pier", "dutch_ship_large_01", "wooden_barrels_01", "wine_barrel_01", "wooden_lantern_01", "cannon_01", "wicker_basket_02", "wooden_bucket_01", "wooden_crate_01", "brass_pot_01", "antique_ceramic_vase_01", "ceramic_vase_02", "fern_02"];
  const parts = Promise.all(ids.map(model)), mThatch = pbr("thatch_roof_angled"), mWall = pbr("bamboo_wall_02"), mSack = pbr("hessian_230");
  parts.catch(() => null);
  G.uMossT.value = surface("moss_wood", "Diffuse", true);
  G.uDetD.value = surface("rough_wood", "Diffuse", true);
  G.uDetN.value = surface("rough_wood", "nor_gl");
  const deckMirror = new Mirror(0, 0.8), waterMirror = new Mirror(WATER, 0.86);
  waterMirror.bend = 0.8;
  patch(mThatch, "thatch", { shade: 0.3 });
  patch(mWall, "wall", { shade: 0.3 });
  patch(mSack, "cloth");
  mSack.normalScale.set(1.7, 1.7);
  mSack.color.setRGB(0.78, 0.72, 0.6);
  mWall.normalScale.set(1.4, 1.4);
  const mWater = patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.01, 0.017, 0.019), roughness: 0.2 }), "water", { mirror: waterMirror, shade: 0.5 }), mSky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: G, vertexShader: "varying vec3 vP; uniform float uLite,uSwell; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); if(uLite*uSwell>0.) gl_Position.z=gl_Position.w*.99999; }", fragmentShader: "varying vec3 vP; uniform sampler2D uNoise,uSky; uniform float uLite,uClear,uSkyOn,uSkyT,uDusk,uSwell; uniform vec3 uSunDir;" + COMMON + DUSK + RIDGES(P.ridges) + "void main(){ vec3 d=normalize(vP-cameraPosition); float n=texture2D(uNoise,vec2(atan(d.x,-d.z)*.35,d.y*.8)).r; vec3 c=fogTint(d)*(.93+.14*n); if(uSkyOn>.5){ vec3 t=textureLod(uSky,vec2(atan(d.x,-d.z)/6.28318+uSkyT,acos(clamp(max(d.y,.004),-1.,1.))/3.14159/.5195),0.).rgb; t=pow(t,vec3(2.2)); t=min(t/(1.-t*.985),vec3(24.)); c=mix(uFogC*.92,t,smoothstep(-.004,.045,d.y)); if(uDusk>0.) c=mix(c,ridges(d,senja(d,t)),uDusk); } if(uLite>.5&&d.y<0.) c*=min(1.,uSwell*1.25)*mix(1.,mix(.38,.8,uDusk),smoothstep(0.,-.22-.4*uDusk,d.y)); gl_FragColor=vec4(c+(uLite>.5?airlight6(cameraPosition,d,90.):vec3(0.)),1.); }" });
  const like = (over, kind, o) => patch(Object.assign(mThatch.clone(), over), kind, o);
  warm([like({}, "deck", { mirror: deckMirror }), mThatch, like({ alphaTest: 0.5 }, "leaf"), like({}, "prop", GLASS)], [mWater, mSky], LIT, SHADED);
  G.uNoise.value = noiseTex();
  G.uWaterN.value = waterNormals();
  const sk = SACKS.map((a, i) => sack(...a, new Float32Array(Uint8Array.from(atob(SETTLED[i]), (c) => c.charCodeAt(0)).buffer)));
  const hdr = await light("kloofendal_misty_morning_puresky");
  {
    const d = hdr.image.data, w = hdr.image.width, h = hdr.image.height, half = hdr.type === THREE.HalfFloatType, get = (i) => half ? THREE.DataUtils.fromHalfFloat(d[i]) : d[i], set = (i, v) => {
      d[i] = half ? THREE.DataUtils.toHalfFloat(Math.min(v, 6e4)) : v;
    };
    let sum = 0, ws = 0, cx = 0, cy = 0;
    for (let y = 0; y < h; y += 2) {
      const c = Math.sin((y + 0.5) / h * PI);
      for (let x = 0; x < w; x += 2) {
        const i = (y * w + x) * 4, l = get(i) * 0.3 + get(i + 1) * 0.6 + get(i + 2) * 0.1;
        sum += l * c;
        ws += c;
        if (y < h / 2) {
          const a = x / w * 2 * PI;
          cx += Math.cos(a) * l * l * c;
          cy += Math.sin(a) * l * l * c;
        }
      }
    }
    const k = ws / sum;
    for (let i = 0; i < d.length; i += 4) {
      const r2 = get(i) * k, g = get(i + 1) * k, b = get(i + 2) * k, l = r2 * 0.3 + g * 0.6 + b * 0.1;
      set(i, (l * 0.5 + r2 * 0.5) * 0.8);
      set(i + 1, (l * 0.5 + g * 0.5) * 0.97);
      set(i + 2, (l * 0.5 + b * 0.5) * 1.16);
    }
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    hdr.needsUpdate = true;
    scene.environment = hdr;
    scene.environmentIntensity = 0.26;
    const az = Math.atan2(cy, cx) / (2 * PI);
    scene.environmentRotation.y = (az - 0.25) * 2 * PI + PI;
  }
  const prep = (m, o = {}) => {
    const c = m.clone();
    c.aoMap = c.roughnessMap;
    c.normalScale.multiplyScalar(1.5);
    c.vertexColors = true;
    for (const k of ["map", "normalMap", "roughnessMap"]) if (c[k]) c[k].anisotropy = 8;
    return Object.assign(c, o);
  };
  const M = Object.fromEntries((await parts).map((m, i) => [ids[i], m]));
  const skin = (mat, over, kind, o) => patch(prep(mat, over), kind, o), mats = (root) => {
    const found = new Set();
    root.traverse((o) => o.isMesh && found.add(o.material));
    return [...found];
  };
  const [poleMat, plankMat] = ["poles", "planks"].map((n) => mats(M.modular_wooden_pier).find((m) => m.name.endsWith(n)));
  const mDeck = skin(plankMat, {}, "deck", { mirror: deckMirror }), mTrim = skin(plankMat, {}, "pole"), mPole = skin(poleMat, {}, "pole"), mRope = skin(plankMat, {}, "rope");
  const shipSkin = new Map(mats(M.dutch_ship_large_01).map((m) => [m, skin(m, { normalScale: new THREE.Vector2(2.4, 2.4) }, m.name.endsWith("sails") ? "sail" : "ship", { shade: 1, fogK: 0.5 })]));
  const goods = {}, stock = (k, from, how = {}, over = {}, kind = "prop") => {
    goods[k] = { from, mat: skin(from.isMesh ? from.material : mats(from)[0], over, kind, how) };
  };
  M.wooden_barrels_01.traverse((o) => o.isMesh && /barrel0[12]$/.test(o.name) && stock("barrel" + o.name.slice(-2), o, { wood: 3.5 }));
  stock("wine", M.wine_barrel_01, { wood: 3.5 });
  stock("bucket", M.wooden_bucket_01, { wood: 2 });
  stock("crate", M.wooden_crate_01, { wood: 2.5 });
  stock("pot", M.brass_pot_01);
  stock("basket", M.wicker_basket_02, {}, { color: new THREE.Color(0.8, 0.7, 0.55) });
  stock("cannon", M.cannon_01);
  stock("vase", M.antique_ceramic_vase_01);
  stock("jar", M.ceramic_vase_02, {}, { color: new THREE.Color(0.16, 0.085, 0.045), roughness: 0.55 });
  M.fern_02.traverse((o) => o.isMesh && stock("fern" + o.name.slice(-1), o, {}, {}, "leaf"));
  const lampSkin = new Map(mats(M.wooden_lantern_01).map((m) => {
    const glass = m.name.endsWith("glass");
    return [m, skin(m, glass ? { transparent: false, depthWrite: true, metalness: 0 } : {}, "prop", glass ? GLASS : { shade: 1, glow: [0.55, 0.2, 0.05] })];
  }));
  const drawn = pictures(renderer), white = new THREE.Color(1, 1, 1), solo = (geo, mat) => {
    const o = new THREE.InstancedMesh(geo, mat, 1);
    o.setMatrixAt(0, new THREE.Matrix4());
    o.setColorAt(0, white);
    return o;
  };
  const pier = new Pier(M.modular_wooden_pier);
  await pause();
  const deck = new GB(), trim = new GB(), poles = new GB(), ropes = new GB(), roof = new GB(), far = new GB(), walls = new GB();
  const S = 2.895, order = [["2", 0, false], ["3", PI, true], ["1", 0, false], ["2", PI, false], ["3", 0, false], ["1", PI, true], ["2", 0, true], ["3", PI, false], ["1", 0, false]];
  order.forEach(([n, rot, flip], i) => pier.section(deck, trim, poles, n, S / 2 - S * i, { rot, flip, seed: i + 3, loose: 1 + i * 0.06, skip: i === 4 ? [5] : i === 6 ? [2, 8] : [] }));
  const r = rng(42), tint = (a, b) => {
    const g = a + r() * (b - a), w = (r() - 0.5) * 0.1;
    return [g + w, g, g - w];
  };
  for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) pier.plank(deck, i * 3 + k * 5, mat4([-1.44 - i * 0.222, 0.135 + (r() - 0.5) * 0.02, -2.74 + k * 2.46 + (r() - 0.5) * 0.1], PI / 2 + (r() - 0.5) * 0.02, 1, (r() - 0.5) * 0.05, (r() - 0.5) * 0.01), tint(0.6, 1.05));
  for (let i = 0; i < 36; i++) pier.plank(deck, i * 7 + 2, mat4([2.5 + (r() - 0.5) * 0.1, (r() - 0.6) * 0.022, 1.45 - i * 0.224], (r() < 0.5 ? PI : 0) + (r() - 0.5) * 0.02, 1, (r() - 0.5) * 0.07, (r() - 0.5) * 0.012), tint(0.6, 1.1));
  pier.pole(poles, "sq0", [-1.34, 0.03, 1.1], [-1.34, 0.03, -4.05], 0.95);
  for (const z of [1, -1.5, -3.95]) for (const x of [-1.5, -4.1]) pier.pole(poles, "p2", [x, -2.6, z], [x, 0.1, z], 1.05);
  for (const z of [1.2, -1.2, -3.7, -6.2]) {
    pier.pole(poles, "p1", [3.62, -2.6, z], [3.62 + r() * 0.06, 0.35 + r() * 0.5, z], 1);
    pier.pole(poles, "sq1", [1.1, -0.17, z], [3.9, -0.17, z], 0.9);
  }
  const roofL = { eave: [-1.02, 2.42], ridge: [-4.5, 4.26], z0: -4.4, z1: 1.75, seed: 5 }, hL = (x) => roofL.eave[1] + (roofL.eave[0] - x) / 3.48 * 1.84;
  [0.92, -1.52, -3.92].forEach((z, i) => {
    pier.pole(poles, "p" + i, [-1.46, 0.08, z], [-1.42, hL(-1.44) - 0.1, z + 0.02], 0.82, [0.72, 0.66, 0.6], i * 2);
    pier.pole(poles, "tall" + i % 2, [-4.12, 0.08, z], [-4.12, hL(-4.12) - 0.1, z], 0.8, [0.6, 0.56, 0.5], i);
    pier.pole(poles, "p1", [-1.3, i === 1 ? 2.56 : 2.28, z - 0.09], [-4.2, i === 1 ? 2.62 : 2.34, z - 0.09], 0.55, [0.66, 0.6, 0.52], i * 3);
  });
  pier.pole(poles, "beam", [-1.44, 2.38, 1.55], [-1.44, 2.36, -4.3], 0.62, [0.7, 0.64, 0.56]);
  pier.pole(poles, "tall1", [-2.95, 3.12, 1.5], [-2.95, 3.12, -4.3], 0.55, [0.6, 0.55, 0.5]);
  thatch(roof, roof, pier, poles, roofL);
  await pause();
  const wall = (ax, az, bx, bz, y0, topA, topB, uo) => {
    const n = 26, m = 16, g = new THREE.PlaneGeometry(1, 1, n, m), P = g.attributes.position, U = g.attributes.uv, len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i) + 0.5, v = P.getY(i) + 0.5, top = topA + (topB - topA) * u, y = y0 + (top - y0) * v, bow2 = Math.sin(u * 9.3 + v * 2) * 0.018 + Math.sin(u * 3.1 - v * 5) * 0.02;
      P.setXYZ(i, ax + (bx - ax) * u + nx * bow2, y, az + (bz - az) * u + nz * bow2);
      U.setXY(i, u * len / 1.75 + uo, y / 1.75);
    }
    g.computeVertexNormals();
    walls.add(g, new THREE.Matrix4(), { tint: [1, 1, 1] });
  };
  wall(-4.06, -3.86, -1.52, -3.86, 0.1, hL(-4.06) - 0.06, hL(-1.52) - 0.06, 0.1);
  wall(-4.04, 0.95, -4.04, -3.86, 0.1, 3.6, 3.6, 0.4);
  for (const x of [-3.4, -2.55]) pier.pole(poles, "p0", [x, 0.1, -3.8], [x + 0.02, hL(x) - 0.1, -3.8], 0.34, [0.8, 0.72, 0.6], x);
  for (const y of [1, 1.85]) pier.pole(poles, "p2", [-4, y, -3.79], [-1.5, y + 0.02, -3.79], 0.27, [0.85, 0.76, 0.62], y);
  const tray = (x, y, z, R, tilt) => {
    const g = new THREE.CircleGeometry(R, 40), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const a = P.getX(i), b = P.getY(i);
      U.setXY(i, a * 0.62 + x, b * 0.62 + y);
      P.setZ(i, 0.05 * (a * a + b * b) / (R * R));
    }
    g.computeVertexNormals();
    const m = mat4([x, y, z], 0, 1, tilt, x * 3);
    walls.add(g, m, { tint: [1.1, 1, 0.85] });
    rope(ropes, Array.from({ length: 24 }, (_, i) => new V3(Math.cos(i / 24 * 6.283) * R, Math.sin(i / 24 * 6.283) * R, 0.055).applyMatrix4(m)), 0.012, [1, 0.9, 0.75], true);
  };
  tray(-2.98, 1.78, -3.7, 0.34, -0.06);
  tray(-2.3, 1.58, -3.7, 0.25, -0.05);
  tray(-2.42, 2.12, -3.71, 0.19, -0.05);
  const roofR = { eave: [1.86, 3], ridge: [4.74, 4.44], z0: -0.5, z1: 1.9, seed: 9 }, hR = (x) => roofR.eave[1] + (x - roofR.eave[0]) / 2.88 * 1.44;
  for (const z of [1.15, -0.34]) {
    pier.pole(poles, z > 0 ? "p2" : "p0", [2.2, -0.02, z], [2.16, hR(2.16) - 0.1, z], 0.95, [0.7, 0.64, 0.58], z * 2);
    pier.pole(poles, "tall0", [3.9, -0.02, z], [3.9, hR(3.9) - 0.1, z], 0.8, [0.6, 0.56, 0.5]);
    pier.pole(poles, "p1", [2, 2.94, z + 0.1], [4.1, 2.98, z + 0.1], 0.5, [0.66, 0.6, 0.52]);
  }
  pier.pole(poles, "beam", [2.12, 3, 1.8], [2.12, 2.98, -0.5], 0.6, [0.7, 0.64, 0.56]);
  thatch(roof, roof, pier, poles, roofR);
  await pause();
  const T5 = pier.sec.section_05, gate = (z, ry = 0, y = 0) => {
    const m = mat4([0, y - 2.645, z], ry).multiply(new THREE.Matrix4().makeTranslation(-1.2, 0, 0));
    poles.add(T5.pole.geo, m, { tint: [0.85, 0.8, 0.74] });
    trim.add(T5.plank.geo, m, { tint: [0.8, 0.74, 0.64] });
  };
  gate(-S * 2, 0);
  gate(-S * 5 + 0.1, PI, -0.1);
  gate(-S * 7, 0, 0.05);
  const walkway = (x, z, y, width, count, handhold = false) => {
    const hz = count * 0.11;
    COL.boxes.push({ x, z, hx: width / 2, hz, a: 0, y0: y - 0.3, y1: y, handhold });
    for (const side of [-1, 1]) {
      const u = x + side * width * 0.34;
      pier.pole(poles, "sq1", [u, y - 0.16, z - hz], [u, y - 0.16, z + hz], 1);
    }
    for (let i = 0; i < count; i++) {
      const size = pier.planks.isl[i % pier.planks.isl.length].size;
      const m = mat4([x, y, z - hz + (i + 0.5) * 0.22], i % 2 * PI, [width / size.x, 1, 0.215 / size.z]);
      pier.plank(trim, i, m, [0.88, 0.78, 0.65]);
    }
  };
  walkway(-0.25, -S * 2 - 0.22, 3.82, 3.7, 7, true);
  walkway(0, -S * 3.5, 3.16, 1.4, 18);
  walkway(0, -S * 5 + 0.1, 3.72, 3.2, 7, true);
  walkway(0, -S * 6, 3.16, 1.9, 8);
  for (const k of [3, 4, 6]) {
    const z = -S * k;
    pier.pole(poles, "beam", [-1.42, 2.86, z], [1.42, 2.86, z], 1);
    for (const x of [-1.22, 1.22]) rope(ropes, wrap([x, 2.74, z], 0.115, 3, 0.035, k), 0.018);
  }
  const lantern = [], hang = (x, y, z, s, ry, o) => {
    lantern.push(mat4([x, y - 0.515 * s, z], ry, s, (r() - 0.5) * 0.05, (r() - 0.5) * 0.06));
    LAMPS.push({ p: new V3(x, y - 0.345 * s, z), ...o });
  };
  const post = (x, z, h, side, s, o) => {
    pier.pole(poles, "p" + Math.floor(r() * 3), [x, -2.6, z], [x + (r() - 0.5) * 0.08, h, z], 0.8, [0.8, 0.75, 0.7], r() * 6);
    pier.pole(poles, "p0", [x + side * 0.16, h - 0.16, z], [x - side * 0.62, h - 0.08, z], 0.42, [0.7, 0.65, 0.6]);
    rope(ropes, wrap([x, h - 0.25, z], 0.092, 4, 0.032, x + z), 0.016);
    rope(ropes, [[x - side * 0.5, h - 0.06, z], [x - side * 0.5, h - 0.24, z]], 8e-3);
    hang(x - side * 0.5, h - 0.2, z, s, r() * 3, o);
  };
  hang(1.92, 2.62, 0.42, 1.5, 0.5, { power: 15, shadow: true, glow: 0.8 });
  rope(ropes, [[1.94, 3, 0.42], [1.92, 2.61, 0.42]], 0.011);
  rope(ropes, wrap([2.12, 2.99, 0.42], 0.1, 3, 0.03, 4).map((v) => new V3(v.x, 2.99 + (v.z - 0.42), 0.42 + (v.y - 2.99))), 0.012);
  hang(-1.36, 2.05, -2.75, 1.35, -0.35, { power: 15, shadow: true, glow: 0.8 });
  rope(ropes, [[-1.4, 2.5, -2.75], [-1.36, 2.04, -2.75]], 0.01);
  hang(-0.62, 2.95, -S * 2, 1.25, 0.2, { power: 13, shadow: true, glow: 1 });
  rope(ropes, [[-0.62, 3.5, -S * 2 - 0.1], [-0.62, 2.94, -S * 2]], 0.01);
  post(1.36, -S * 3, 2.35, 1, 1.15, { power: 11, glow: 1.1 });
  post(-1.36, -S * 4, 2.45, -1, 1.15, { power: 11, glow: 1.2 });
  hang(0.55, 2.7, -S * 5 + 0.1, 1.2, 0.8, { power: 11, glow: 1.3 });
  rope(ropes, [[0.55, 3.4, -S * 5], [0.55, 2.7, -S * 5 + 0.1]], 0.01);
  post(1.36, -S * 6, 2.5, 1, 1.15, { glow: 1.4 });
  post(-1.36, -S * 7.02, 2.4, -1, 1.1, { glow: 1.5 });
  for (const sx of [-1, 1]) for (let k = 2; k < 7; k++) {
    const x = sx * 1.22;
    if (sx > 0 && k < 3) continue;
    rope(ropes, sag([x, 0.58 + r() * 0.1, -S * k], [x, 0.56 + r() * 0.1, -S * (k + 1)], 0.16 + r() * 0.12), 0.019, [0.9, 0.86, 0.8]);
    rope(ropes, wrap([x, 0.5, -S * k], 0.125, 3, 0.035, k * sx), 0.018);
    const h = 0.78 + r() * 0.2;
    pier.pole(poles, "p" + k % 3, [x, -2.6, -S * k], [x, k === 2 || k === 5 ? h : 2.94, -S * k], 0.95, [0.85, 0.8, 0.75], r() * 6);
  }
  await pause();
  const inst = {}, place = (k, p, ry = 0, s = 1, rx = 0, rz = 0, c = [1, 1, 1]) => (inst[k] ??= []).push([mat4(p, ry, s, rx, rz), c, { p, ry, s, tilt: !!(rx || rz) }]);
  const F = 0.135;
  place("barrel01", [-1.98, F, -0.42], 0.6);
  place("barrel02", [-2.72, F, -0.12], 2.1);
  place("barrel01", [-3.35, F, -0.8], 4);
  place("barrel02", [-2.62, F, -0.98], 1.2, 0.94, 0, 0, [0.8, 0.8, 0.8]);
  place("bucket", [-1.96, F + 0.915, -0.42], 0.8, 1.02);
  place("basket", [-2.7, F + 0.92, -0.14], 2.4, 1.75);
  place("crate", [-1.92, F, -1.32], 1.45, 1.05, 0, 0, [0.75, 0.72, 0.7]);
  place("crate", [-1.98, F + 0.355, -1.36], 1.7, 0.9, 0, 0, [0.62, 0.6, 0.58]);
  place("basket", [-1.95, F + 0.67, -1.36], 0.3, 1.5);
  for (let i = 0; i < 4; i++) pier.plank(trim, i * 2 + 1, mat4([-2.36 - i * 0.215, 0.86 + (r() - 0.5) * 0.012, -2.62], PI / 2 + (r() - 0.5) * 0.02), tint(0.7, 1.05));
  for (const [x, z] of [[-2.4, -1.62], [-2.95, -1.62], [-2.4, -3.55], [-2.95, -3.55]]) pier.pole(poles, "p0", [x, 0.1, z], [x, 0.8, z], 0.42, [0.7, 0.65, 0.6]);
  place("pot", [-2.42, 0.86, -1.72], 0.4, 1.35);
  place("jar", [-2.72, 0.86, -2.05], 1, 1.25);
  place("jar", [-2.42, 0.86, -2.35], 2, 1, 0, 0, [1.5, 1.2, 0.9]);
  place("vase", [-2.72, 0.86, -2.62], 0, 1.05);
  place("basket", [-2.4, 0.86, -2.88], 1.2, 1.55);
  place("jar", [-2.68, 0.86, -3.2], 4, 1.35, 0, 0, [0.8, 0.8, 0.8]);
  place("jar", [-1.78, F, -2.55], 0, 2.3, 0, 0, [0.75, 0.7, 0.65]);
  place("jar", [-1.72, F, -3.12], 2, 2, 0, 0, [1.3, 1, 0.75]);
  place("bucket", [-2.2, F, -2.1], 1, 1.1);
  place("barrel02", [2.12, 0, -1.72], 0.4);
  place("barrel01", [2.9, 0, -1.52], 2.2);
  place("barrel01", [2.52, 0, -2.38], 1.1);
  place("wine", [3.3, 0, -2.3], 0.5);
  place("barrel02", [2.55, 0.92, -1.86], 3.1, 0.97, 0, 0.03, [0.82, 0.8, 0.78]);
  place("crate", [1.9, 0, -0.42], 0.35, 1.1, 0, 0, [0.7, 0.68, 0.66]);
  place("crate", [1.96, 0.37, -0.46], 0.12, 1, 0, 0, [0.85, 0.82, 0.8]);
  place("crate", [2.86, 0, -0.38], -0.2, 1.15, 0, 0, [0.65, 0.63, 0.6]);
  place("basket", [2.05, 0.71, -0.44], 2.2, 1.7);
  place("bucket", [1.52, 0, -1.05], 2.2, 1.12);
  place("crate", [1.78, 0, -3.1], 1.2, 1.05, 0, 0, [0.7, 0.68, 0.66]);
  place("basket", [1.02, 0.105, -1.85], 1.1, 1.9, 1.45, 0.25);
  place("cannon", [2.72, 0, -4.6], 2.05, 1);
  place("jar", [1.62, 0, -2.35], 0, 1.9, 0, 0, [0.9, 0.8, 0.7]);
  for (const [k, x, y, z, ry, s] of [["b", -1.36, -0.04, -4.42, 4, 0.8], ["a", -1.3, -0.02, -5, 1, 0.8], ["c", 1.34, -0.05, -6.42, 1, 0.7], ["d", 1.28, 0, -5.9, 3, 0.8], ["b", 3.75, -0.04, -3.3, 2, 0.8], ["a", 1.34, -0.02, -3.62, 5, 0.7], ["d", -1.27, 0, -0.28, 2, 0.7], ["a", 1.3, 0, 0.1, 0.4, 0.62], ["c", -1.36, -0.05, -8.8, 2, 0.8], ["b", 1.4, -0.05, -8.5, 5, 0.7], ["c", -4, hL(-4) + 0.1, -4.2, 1, 1], ["a", -1.42, 0.1, -3.72, 3, 0.7]]) place("fern" + k, [x, y, z], ry, s);
  litter(roof, 260, (q) => {
    const e = q();
    return [e < 0.5 ? -1.18 + q() * q() * 0.9 : 1.25 - q() * q() * 0.8, 1.2 - q() * 8];
  }, 0, 5);
  litter(roof, 160, (q) => [1.3 + q() * 1.6, 0.8 - q() * 4.5], 0, 6);
  litter(roof, 120, (q) => [-1.4 - q() * 0.9, 1 - q() * 4.6], F, 7);
  for (const [x, z, h, l] of [[3, -9.4, 0.5, 0.12], [3.25, -9.6, 0.15, -0.05], [4.5, -11.2, 0.9, -0.1], [2.5, -13.2, 0.4, 0.05], [5.6, -14.5, 1.1, 0.16], [7.4, -7.6, 0.7, -0.1], [8.6, -9.5, 1.2, 0.1], [-2.7, -7.4, 0.5, -0.08], [-3.3, -11.6, 0.8, 0.1]]) pier.pole(poles, "p" + Math.abs(Math.round(x * 3)) % 3, [x, -2.7, z], [x + l, h, z + l * 0.6], 1.05, [0.8, 0.76, 0.72], x * 2);
  rope(ropes, sag([3.1, 0.35, -9.4], [4.42, 0.7, -11.2], 0.3), 0.02);
  rope(ropes, sag([1.25, 0.6, -S * 3], [3.05, 0.3, -9.4], 0.35), 0.02);
  [[2.75, 0.385, -0.42, 0.3, 0], [3.35, 0, 0.1, 1.2, 1], [2.62, 0, 0.28, 1.9, 0], [2.68, 0.165, 0.22, 1.5, 1], [-3.3, F, -1.75, 0.2, 0], [-3.28, F + 0.165, -1.8, 0.5, 1], [-2.05, F, 0.32, 1.35, 1], [-2.05, F + 0.17, 0.3, 1.75, 0]].forEach(([x, y, z, ry, k]) => place("sack" + k, [x, y, z], ry, 1, 0, 0, tint(0.62, 0.95)));
  coil(ropes, [0.98, 0.01, -3.35], 0.33, 4, 0.021, 3, [1, 0.95, 0.85]);
  coil(ropes, [-0.98, 0.01, -6.4], 0.3, 3, 0.02, 8);
  coil(ropes, [-1.98, F + 0.335, 0.28], 0.2, 3, 0.015, 12);
  rope(ropes, sag([-1.42, 1.85, -1.44], [-1.42, 1.72, -3.84], 0.5), 0.017);
  rope(ropes, wrap([-1.44, 1.78, -1.5], 0.1, 5, 0.034, 6), 0.017);
  rope(ropes, wrap([2.18, 1.5, -0.34], 0.108, 6, 0.036, 2), 0.018);
  rope(ropes, wrap([2.18, 1.35, 1.15], 0.108, 5, 0.036, 2), 0.018);
  for (const [x, y, z, l] of [[2.03, 1.62, -0.28, 0.5], [-1.36, 1.7, 0.9, 0.55]]) for (let i = 0; i < 4; i++) rope(ropes, Array.from({ length: 17 }, (_, k) => {
    const a = k / 16 * 2 * PI;
    return new V3(x + Math.sin(a) * (0.09 + i * 8e-3) + (r() - 0.5) * 6e-3, y - l * (0.5 - 0.5 * Math.cos(a)) * (1 - i * 0.05), z + (i - 1.5) * 0.03);
  }), 0.013);
  rope(ropes, sag([0.9, 3.42, -S * 2], [2.14, 2.95, -0.4], 0.3), 0.016);
  rope(ropes, sag([-1.15, 3.3, -S * 2], [-1.44, 2.4, -4.2], 0.15), 0.014);
  await pause();
  const ship = new THREE.Group(), sh = 1.45;
  for (const { mat, geo } of flatten(M.dutch_ship_large_01)) {
    ship.add(solo(geo, shipSkin.get(mat)));
  }
  const dir = new V3(-0.56, 0, 0.8285), bow = new V3(3.7, 0, -18.4);
  ship.scale.setScalar(sh);
  ship.position.copy(bow).addScaledVector(dir, -17.2 * sh);
  ship.position.y = WATER - 0.1;
  ship.rotation.y = Math.atan2(-dir.z, dir.x);
  ship.rotation.z = 0.01;
  scene.add(ship);
  const on = (x, y, z) => {
    ship.updateMatrixWorld(true);
    return new V3(x, y, z).applyMatrix4(ship.matrixWorld);
  };
  for (const [a, b, s] of [[[15.2, 6.2, 1.6], [1.22, 0.6, -S * 5], 0.7], [[14.2, 6.2, 2.4], [1.22, 0.6, -S * 6], 0.5], [[16.3, 6.6, 0.4], [1.3, 0.7, -S * 4], 1]]) rope(ropes, sag(on(...a).toArray(), b, s, 24), 0.034, [0.8, 0.75, 0.7]);
  const l1 = on(14.2, 6.9, -2.5), l3 = on(8, 6.2, -4);
  for (const [l, g] of [[l1, 1.5], [l3, 1.6]]) {
    lantern.push(mat4([l.x, l.y - 0.2, l.z], 1, 1.5));
    LAMPS.push({ p: l, glow: g });
  }
  for (const [x, y, z] of gangway(pier, trim, poles, ropes)) {
    lantern.push(mat4([x, y - 0.6, z], 1, 1.15));
    LAMPS.push({ p: new V3(x, y - 0.4, z), glow: 1.2 });
  }
  const huts = [], hut = (x, z, w, d, h) => {
    const y = -0.1;
    COL.boxes.push({ x, z: z + d / 2 - 0.05, hx: w / 2, hz: 0.06, a: 0, y0: y, y1: y + h }, { x: x + w / 2, z, hx: 0.06, hz: d / 2, a: 0, y0: y, y1: y + h });
    huts.push({ x0: x - w / 2 - 0.7, x1: x + w / 2 + 0.7, z0: z - d / 2 - 0.5, z1: z + d / 2 + 0.5, h: (u) => y + h + w * 0.42 - Math.abs(u - x) * (w * 0.42 + 0.25) / (w / 2 + 0.7) });
    for (const px of [-w / 2, 0, w / 2]) for (const pz of [-d / 2, d / 2]) pier.pole(poles, "p1", [x + px, -2.6, z + pz], [x + px, y + h, z + pz], 1);
    pier.pole(poles, "sq0", [x - w / 2 - 0.3, y, z + d / 2], [x + w / 2 + 0.3, y, z + d / 2], 1);
    wall(x - w / 2, z + d / 2 - 0.05, x + w / 2, z + d / 2 - 0.05, y, y + h, y + h, 0.3);
    wall(x + w / 2, z + d / 2, x + w / 2, z - d / 2, y, y + h, y + h, 0.7);
    thatch(far, far, pier, poles, { eave: [x + w / 2 + 0.7, y + h - 0.25], ridge: [x, y + h + w * 0.42], z0: z - d / 2 - 0.5, z1: z + d / 2 + 0.5, seed: 21, lod: 0.4 });
    thatch(far, far, pier, poles, { eave: [x - w / 2 - 0.7, y + h - 0.25], ridge: [x, y + h + w * 0.42], z0: z - d / 2 - 0.5, z1: z + d / 2 + 0.5, seed: 22, lod: 0.4 });
  };
  await pause();
  hut(-6.4, -19, 3.6, 3.4, 2.2);
  trunk(COL, palm(far, poles, [-7.6, -1.6, -15], [-4.5, 7.7, -14.2], 4, 1.05), 0.135);
  trunk(COL, palm(far, poles, [-7, -1.6, -23], [-3, 10.6, -22.5], 9, 1.15), 0.135);
  await pause();
  trunk(COL, palm(far, poles, [-10.5, -1.6, -20], [-8.4, 8.6, -19], 14, 1.1), 0.135);
  [["1", 0, true], ["2", PI, false], ["3", 0, true], ["1", PI, false], ["2", 0, false], ["3", PI, true]].forEach(([n, rot, flip], i) => pier.section(deck, trim, poles, n, S / 2 + S * (i + 1), { rot, flip, seed: 40 + i, loose: 1.1 }));
  [["2", 0, false], ["3", PI, true]].forEach(([n, rot, flip], i) => pier.section(deck, trim, poles, n, S / 2 - S * (9 + i), { rot, flip, seed: 60 + i, loose: 1.4 }));
  gate(S * 3, PI, 0.03);
  post(-1.36, S * 2, 2.4, -1, 1.15, { power: 11, glow: 1.1 });
  hang(0.6, 2.72, S * 3 - 0.08, 1.2, 1.1, { power: 11, glow: 1.2 });
  rope(ropes, [[0.6, 3.4, S * 3], [0.6, 2.7, S * 3 - 0.08]], 0.01);
  for (const sx of [-1, 1]) for (let k = 1; k < 6; k++) {
    const x = sx * 1.22;
    if (sx < 0 || k > 1) rope(ropes, sag([x, 0.6, S * k], [x, 0.58, S * (k + 1)], 0.2 + 0.03 * k), 0.019, [0.9, 0.86, 0.8]);
    rope(ropes, wrap([x, 0.5, S * k], 0.125, 3, 0.035, k * sx + 9), 0.018);
    pier.pole(poles, "p" + k % 3, [x, -2.6, S * k], [x, 0.84, S * k], 0.95, [0.85, 0.8, 0.75], k * 2.1 + sx);
  }
  place("barrel01", [-0.72, 0, 10.95], 0.4);
  place("barrel02", [0.1, 0, 11.2], 2.4);
  place("barrel02", [-0.3, 0.92, 11.1], 1.1, 0.96, 0, 0.02, [0.8, 0.8, 0.8]);
  place("crate", [0.82, 0, 10.85], 0.2, 1.1, 0, 0, [0.7, 0.68, 0.66]);
  place("crate", [0.86, 0.37, 10.9], -0.1, 1, 0, 0, [0.85, 0.82, 0.8]);
  place("basket", [-0.2, 0, 10.25], 0.7, 1.7);
  place("bucket", [0.95, 0, 10.2], 2, 1.05);
  place("barrel02", [-0.86, 0, -22.4], 3, 0.96);
  place("jar", [-0.98, 0, -21.5], 1, 1.9);
  await pause();
  hut(6.6, 14.5, 3.6, 3.4, 2.2);
  hut(-6.8, 19.5, 4.2, 3.4, 2.3);
  await pause();
  trunk(COL, palm(far, poles, [8.6, -1.6, 19], [6.2, 8.4, 18], 21, 1.1), 0.135);
  trunk(COL, palm(far, poles, [-8.8, -1.6, 14], [-5.6, 8, 13.2], 26, 1.1), 0.135);
  for (const [x, z, h, l] of [[-2.9, 6.4, 0.6, 0.1], [3.1, 7.8, 0.9, -0.1], [-3.8, 9.6, 0.3, 0.06], [4.4, 5, 1.1, 0.12], [2.7, 12.6, 0.5, -0.06], [5.2, -17.5, 0.9, 0.1], [-3.4, -17.2, 0.7, -0.1]]) pier.pole(poles, "p" + Math.abs(Math.round(z)) % 3, [x, -2.7, z], [x + l, h, z + l * 0.5], 1.05, [0.8, 0.76, 0.72], z);
  for (const z of [-S * 2, -S * 5 + 0.1, -S * 7, S * 3]) for (const x of [-1.19, 1.19]) COL.circles.push({ x, z, r: 0.13, y0: -1, y1: 3.7 });
  COL.circles.push({ x: 0.98, z: -3.35, r: 0.34, y0: 0, y1: 0.3 }, { x: -0.98, z: -6.4, r: 0.31, y0: 0, y1: 0.3 });
  for (const l of LAMPS) if (Math.abs(l.p.x) < 4 && l.p.y < 2) COL.circles.push({ x: l.p.x, z: l.p.z, r: 0.17, y0: l.p.y - 0.25, y1: l.p.y + 0.3 });
  const solid = (x0, z0, x1, z1, y0, y1) => COL.boxes.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, a: 0, y0, y1 });
  wedge((a, b, y0, y1) => solid(a, -3.9, b, -3.8, y0, y1), -4.1, -1.5, 0, (x) => hL(x) - 0.08, 5);
  solid(-4.1, -3.9, -4, 0.98, 0, 3.6);
  solid(-3.12, -3.85, -2.24, -1.4, 0.1, 1.1);
  const stageY = 1.3;
  solid(1.2, 3.38, 3.9, 5.62, 0, stageY);
  for (let i = 0; i < 10; i++) {
    const size = pier.planks.isl[i % pier.planks.isl.length].size;
    const m = mat4([2.55, stageY, 3.38 + (i + 0.5) * 0.224], i % 2 * PI, [2.7 / size.x, 1, 0.22 / size.z]);
    pier.plank(trim, i, m, [0.95, 0.82, 0.66]);
  }
  for (const x of [1.46, 3.64]) {
    pier.pole(poles, "sq1", [x, 1.15, 3.34], [x, 1.15, 5.66], 1);
    for (const z of [3.6, 5.4]) {
      pier.pole(poles, "p1", [x, -2.6, z], [x, 1.14, z], 1.12);
      rope(ropes, wrap([x, 0.95, z], 0.13, 4, 0.034, z), 0.018);
    }
  }
  place("crate", [3.6, stageY, 5.08], PI / 2);
  place("crate", [3.6, stageY + 0.35, 5.06], 1.48, 0.96);
  place("barrel01", [3.5, stageY, 4.12], 0.6);
  WORLD.roofs.push({ x0: -4.55, x1: -1, z0: -4.5, z1: 1.8, h: hL }, { x0: 1.8, x1: 4.8, z0: -0.6, z1: 1.95, h: hR }, ...huts);
  await pause();
  const add = (gb, m, cast = true) => {
    const g = gb.build(), P = g.attributes.position.array, I = g.index.array, by = new Map(), out = new THREE.Group();
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = (P[a] + P[b] + P[c]) / 3, k = Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / 7) * 3 + (x < -4.7 ? 0 : x > 4.8 ? 2 : 1);
      let l = by.get(k);
      if (!l) by.set(k, l = []);
      l.push(I[i], I[i + 1], I[i + 2]);
    }
    for (const l of by.values()) {
      const q = new THREE.BufferGeometry();
      for (const n of ["position", "normal", "uv", "color"]) q.setAttribute(n, g.attributes[n]);
      q.setIndex(new THREE.Uint32BufferAttribute(l, 1));
      const bb = new THREE.Box3(), v = new V3();
      for (const n of l) bb.expandByPoint(v.set(P[n * 3], P[n * 3 + 1], P[n * 3 + 2]));
      q.boundingBox = bb;
      q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const o = solo(q, m);
      o.castShadow = cast;
      o.receiveShadow = true;
      out.add(o);
    }
    scene.add(out);
    return out;
  };
  const deckMesh = add(deck, mDeck), trimMesh = add(trim, mTrim), poleMesh = add(poles, mPole), ropeMesh = add(ropes, mRope), roofMesh = add(roof, mThatch), farMesh = add(far, mThatch, false), wallMesh = add(walls, mWall);
  await pause();
  const propMeshes = [], masked = [], small = [], lampMeshes = [];
  ship.children.forEach((o) => {
    if (o.material.alphaTest > 0) masked.push(o);
    if (/rigging/.test(o.material.name)) small.push(o);
  });
  const src = {}, alone = (o) => {
    const gb = new GB();
    gb.add(o.geometry, new THREE.Matrix4());
    return gb.build();
  };
  for (const [k, { from, mat }] of Object.entries(goods)) src[k] = [{ geo: from.isMesh ? alone(from) : flatten(from)[0].geo, mat }];
  src.sack0 = [{ geo: sk[0], mat: mSack }];
  src.sack1 = [{ geo: sk[1], mat: mSack }];
  for (const [k, list] of Object.entries(inst)) for (const { geo, mat } of src[k]) {
    const o = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([m, c], i) => {
      o.setMatrixAt(i, m);
      o.setColorAt(i, new THREE.Color(...c));
    });
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    scene.add(o);
    o.name = k;
    propMeshes.push(o);
    if (k.startsWith("fern")) masked.push(o);
    else if (/basket|pot|vase|bucket/.test(k)) small.push(o);
  }
  for (const [k, list] of Object.entries(inst)) {
    if (k.startsWith("fern")) continue;
    const bb = new THREE.Box3();
    for (const { geo } of src[k]) {
      geo.computeBoundingBox();
      bb.union(geo.boundingBox);
    }
    const sz = bb.getSize(new V3()), mid = bb.getCenter(new V3());
    for (const [m, , q] of list) {
      const w = new THREE.Box3().copy(bb).applyMatrix4(m), c = mid.clone().applyMatrix4(m);
      if (w.min.y > 1.75) continue;
      if (k === "cannon") {
        const s = Math.sin(q.ry), e = Math.cos(q.ry), [x, y, z] = q.p;
        COL.boxes.push({ x, z, hx: 0.6, hz: 0.66, a: q.ry, y0: y, y1: y + 0.66 }, { x: x + s * 1.14, z: z + e * 1.14, hx: 0.17, hz: 0.48, a: q.ry, y0: y + 0.45, y1: y + 0.77 });
      } else if (/barrel|wine|jar|pot|vase|bucket|basket/.test(k)) COL.circles.push({ x: c.x, z: c.z, r: Math.max(sz.x, sz.z) / 2 * q.s * 0.95, y0: w.min.y, y1: w.max.y });
      else COL.boxes.push({ x: c.x, z: c.z, hx: sz.x / 2 * q.s, hz: sz.z / 2 * q.s, a: q.ry, y0: w.min.y, y1: w.max.y });
    }
  }
  for (const { mat, geo } of flatten(M.wooden_lantern_01)) {
    const o = new THREE.InstancedMesh(geo, lampSkin.get(mat), lantern.length);
    lantern.forEach((a, i) => {
      o.setMatrixAt(i, a);
      o.setColorAt(i, white);
    });
    o.frustumCulled = false;
    scene.add(o);
    lampMeshes.push(o);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mWater);
  water.rotation.x = -PI / 2;
  water.position.set(0, WATER, -60);
  scene.add(water);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), mSky);
  sky.renderOrder = -1;
  scene.add(sky);
  const sun = new THREE.DirectionalLight(new THREE.Color(0.72, 0.86, 1), 1);
  sun.position.set(3.5, 11, -17);
  sun.target.position.set(0, 0, -3);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(P.sun, P.sun);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -9, near: 1, far: 45 });
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.02 * Math.max(1, 2048 / P.sun);
  sun.shadow.radius = 5;
  for (const l of LAMPS) if (l.power) {
    const p = new THREE.PointLight(new THREE.Color(1, 0.52, 0.19), l.power, 9, 2);
    p.position.copy(l.p);
    if (l.shadow) {
      p.castShadow = true;
      p.shadow.mapSize.set(P.lamp, P.lamp);
      p.shadow.bias = -6e-3;
      p.shadow.normalBias = 0.03;
      p.shadow.radius = 3.5;
      p.shadow.camera.near = 0.12;
    }
    l.light = p;
    scene.add(p);
  }
  [[[-4.7, 0.1, -4.3], [-1.2, 3.9, 1.7]], [[1.8, -0.05, -1], [4.5, 3.6, 1.8]], [[-1.4, -2.2, -30], [1.4, -0.06, 21]], [[-4.6, -2.2, -4.3], [-1.2, 0.08, 1.3]], [[1.2, -2.2, -6.6], [4.1, -0.06, 1.7]]].forEach(([a, b]) => {
    G.uBoxA.value.push(new V3(...a));
    G.uBoxB.value.push(new V3(...b));
  });
  await pause();
  const packs = [...propMeshes, ...lampMeshes].map((o) => {
    o.geometry.computeBoundingSphere();
    const b = o.geometry.boundingSphere, m = new THREE.Matrix4(), list = [];
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      list.push({ c: b.center.clone().applyMatrix4(m), r: b.radius * m.getMaxScaleOnAxis() });
    }
    return { o, list, M: o.instanceMatrix.array.slice(), C: o.instanceColor?.array.slice(), lamp: lampMeshes.includes(o) };
  }), fr = new THREE.Frustum(), sp = new THREE.Sphere(), pm = new THREE.Matrix4();
  for (const p of packs) {
    p.o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    p.o.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  }
  const cull = (view, proj, reach) => {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(proj, view.matrixWorldInverse));
    for (const { o, list, M: M2, C, lamp } of packs) {
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const { c, r: r2 } = list[i];
        sp.center.copy(c);
        sp.radius = r2;
        if (!lamp && c.distanceTo(view.position) > reach || !fr.intersectsSphere(sp)) continue;
        o.instanceMatrix.array.set(M2.subarray(i * 16, i * 16 + 16), n * 16);
        if (C) o.instanceColor.array.set(C.subarray(i * 3, i * 3 + 3), n * 3);
        n++;
      }
      o.count = n;
      o.instanceMatrix.needsUpdate = true;
      if (C) o.instanceColor.needsUpdate = true;
    }
  };
  G.uTL.value.forEach((v, i) => v.copy(LAMPS[i].p));
  deckMirror.onCull = (v, cam) => cull(v, cam.projectionMatrix, 12);
  waterMirror.onCull = (v, cam) => cull(v, cam.projectionMatrix, 1);
  if (LAMPS.filter((l) => l.power).length !== LIT || LAMPS.filter((l) => l.shadow).length !== SHADED) console.warn("LIT and SHADED in scene.js no longer match the lamps, so loading is slower");
  return { scene, drawn, leaves: [...farMesh.children], ropes: ropeMesh, wood: [poleMesh, trimMesh], deckMirror, waterMirror, deckMesh, water, sun, hideInDeck: [deckMesh, water, trimMesh, farMesh, ...small], hideInWater: [water, roofMesh, farMesh, wallMesh, trimMesh, ...propMeshes, ...ship.children.filter((o) => /rigging/.test(o.material.name))], kit: { pier, goods: src, lamp: flatten(M.wooden_lantern_01).map(({ mat, geo }) => ({ geo, mat: lampSkin.get(mat) })), mats: { deck: mDeck, trim: mTrim, pole: mPole, rope: mRope, thatch: mThatch, wall: mWall, sack: mSack } }, cull, noPre: [sky, water, ropeMesh, ...masked, ...small, ...propMeshes.filter((o) => o.name === "cannon"), ...lampMeshes] };
}
export {
  LAMPS,
  WORLD,
  buildScene
};
