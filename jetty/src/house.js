import * as THREE from "three";
import { GB, flatten, mat4 } from "./kit.js";
import { model, surface } from "./load.js";
import { rng } from "./noise.js";
import { patch } from "./shading.js";
import { buildRooms } from "./tok.js";
import { buildYard } from "./yard.js";
import { ss } from "./sums.js";
const { sin, cos, min, max, abs, floor, PI } = Math;

export const ROOM = { x: 2.4, z: 2.2, top: 2.72, desk: 0.8, lay: -1.61 };
const IDS = ["television_02", "painted_wooden_cabinet", "wooden_table_02", "plastic_monobloc_chair_01", "ceiling_fan", "wall_clock", "hanging_picture_frame_02", "hanging_picture_frame_03", "standing_picture_frame_01", "round_spectacles", "vintage_oil_lamp", "sungka_board", "digital_wrist_watch", "plastic_thermos", "desk_lamp_arm_01", "mounted_fluorescent_lights"];
const SHINE = { desk_lamp_arm_01_light: [5, 2.9, 1.3], mounted_fluorescent_lights_glass: [3.6, 4.3, 4.6] };
const FADE = `{ if(uGone>0.){ float n=texture2D(uNoise,vWPos.xz*.7+vWPos.y*.45).r*.6+texture2D(uNoise,vWPos.zy*2.1+vWPos.x*1.3).g*.4, k=n-uGone*1.15+.1; if(k<0.) discard; totalEmissiveRadiance+=vec3(1.,.34,.06)*smoothstep(.06,0.,k)*1.6*min(1.,uGone*7.); } }`;
const ZONE = `uniform float uGone;
float lampAt(int i){ bool a=vWPos.x<2.43, b=vWPos.z<3.53; if(i<3||i==7) return 1.; if(i==8) return !a&&b?1.:0.; if(i==9) return !a&&!b?1.:0.; return a&&vWPos.z<2.23?1.:0.; }`;
const LIT = THREE.ShaderChunk.lights_fragment_begin.replace("getPointLightInfo( pointLight, geometryPosition, directLight );", "$&\n directLight.color*=lampAt(i);").replace("getDirectionalLightInfo( directionalLight, directLight );", "$&\n directLight.color*=lampAt(3);");

export const paint = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const glow = (g, x, y, r, rgb, a = 1) => {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, `rgba(${rgb},${a})`);
  s.addColorStop(0.35, `rgba(${rgb},${a * 0.32})`);
  s.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = s;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};

export async function buildHouse({ vase } = {}) {
  const house = await model("house"), part = Object.fromEntries(IDS.map((k, i) => [k, house.children[i]]));
  const root = new THREE.Group(), fades = [];
  const fade = (born, wide = 0.06) => {
    const f = { born, end: min(2026, born + 2 + (2026 - born) * wide), gone: { value: 0 }, list: [] };
    fades.push(f);
    return f;
  };
  const skin = (over, f, o = {}) => {
    const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0, ...over }), "plain", { shade: 1, extra: FADE, fragPars: ZONE, ...o }), base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      base(s);
      s.uniforms.uGone = f.gone;
      s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", LIT);
    };
    return m;
  };
  const show = (geo, mat, f, cast = true, to = root) => {
    const o = new THREE.Mesh(geo, mat);
    o.castShadow = cast;
    o.receiveShadow = true;
    f?.list.push(o);
    to.add(o);
    return o;
  };
  const known = {}, planks = (id) => known[id] ??= { map: surface(id, "Diffuse", true), normalMap: surface(id, "nor_gl"), roughnessMap: surface(id, "arm"), aoMap: null };
  const cube = (gb, [x0, y0, z0], [x1, y1, z1], k, tint, flip = false) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) + m[0], y = P.getY(i) + m[1], z = P.getZ(i) + m[2], [a, b] = abs(N.getX(i)) > 0.5 ? [z, y] : abs(N.getY(i)) > 0.5 ? [x, z] : [x, y];
      U.setXY(i, (flip ? b : a) / k, (flip ? a : b) / k);
    }
    gb.add(g, mat4(m), { tint });
  };
  const { x: X, z: Z, top: H } = ROOM, built = fade(1931, 0.1), T = 0.06, WIN = [-1.02, 1.02, 0.98, 2.2], door = { leaf: new THREE.Group(), plug: new THREE.Group() };
  {
    const wall = new GB(), trim = new GB(), dark = new GB(), mint = [0.36, 0.56, 0.47], cream = [0.62, 0.57, 0.45], [a, b, c, d] = WIN;
    cube(wall, [-X, 0, -Z - T], [a, H, -Z], 1.5, mint);
    cube(wall, [b, 0, -Z - T], [X, H, -Z], 1.5, mint);
    cube(wall, [a, 0, -Z - T], [b, c, -Z], 1.5, mint);
    cube(wall, [a, d, -Z - T], [b, H, -Z], 1.5, mint);
    cube(wall, [-X - T, 0, -Z], [-X, H, Z], 1.5, mint);
    cube(wall, [X, 0, -Z], [X + T, H, Z], 1.5, mint);
    cube(wall, [-X, 0, Z], [0.95, H, Z + T], 1.5, mint);
    cube(wall, [1.8, 0, Z], [X, H, Z + T], 1.5, mint);
    cube(wall, [0.95, 2.05, Z], [1.8, H, Z + T], 1.5, mint);
    const mints = skin(planks("distressed_painted_planks"), built), plug = new GB();
    show(wall.build(), mints, built);
    cube(plug, [0.95, 0, Z], [1.8, 2.05, Z + T], 1.5, mint);
    show(plug.build(), mints, built, true, door.plug);
    for (const [p, q] of [[[-X, 0, -Z], [X, 0.11, -Z + 0.02]], [[-X, 0, -Z], [-X + 0.02, 0.11, Z]], [[X - 0.02, 0, -Z], [X, 0.11, Z]], [[-X, 0.9, -Z], [a, 0.95, -Z + 0.025]], [[b, 0.9, -Z], [X, 0.95, -Z + 0.025]], [[-X, 0.9, -Z], [-X + 0.025, 0.95, Z]], [[X - 0.025, 0.9, -Z], [X, 0.95, Z]], [[a - 0.09, c - 0.07, -Z - 0.03], [b + 0.09, c, -Z + 0.13]], [[a - 0.08, d, -Z - 0.03], [b + 0.08, d + 0.09, -Z + 0.035]], [[a - 0.08, c, -Z - 0.03], [a, d, -Z + 0.035]], [[b, c, -Z - 0.03], [b + 0.08, d, -Z + 0.035]]]) cube(trim, p, q, 1.2, cream);
    for (const x of [a + 0.68, b - 0.68]) cube(trim, [x - 0.02, c, -Z - 0.045], [x + 0.02, d, -Z - 0.005], 1.2, cream);
    for (const x of [a + 0.34, 0, b - 0.34]) cube(trim, [x - 0.008, c, -Z - 0.035], [x + 0.008, d, -Z - 0.018], 1.2, cream);
    cube(trim, [a, d - 0.32, -Z - 0.04], [b, d - 0.29, -Z - 0.01], 1.2, cream);
    for (const x of [-X, X]) for (const z of [-Z, Z]) cube(dark, [x - 0.07, 0, z - 0.07], [x + 0.07, H, z + 0.07], 0.9, [0.3, 0.2, 0.13]);
    for (const z of [-1.1, 0, 1.1]) cube(dark, [-X, H - 0.12, z - 0.05], [X, H, z + 0.05], 0.9, [0.3, 0.2, 0.13], true);
    cube(trim, [-X, H, -Z], [X, H + 0.03, Z], 1.6, [0.52, 0.49, 0.41], true);
    const white = planks("white_planks_clean");
    show(trim.build(), skin(white, built), built);
    show(dark.build(), skin({ ...white, roughness: 0.7 }, built), built);
    const boards = new GB(), sheet = new GB(), lino = fade(1974);
    cube(boards, [-X, -0.05, -Z], [X, -0.004, Z], 1.3, [0.26, 0.17, 0.1], true);
    show(boards.build(), skin(white, built), built, false);
    cube(sheet, [-X, -0.004, -Z], [X, 0, Z], 1.7, [0.62, 0.5, 0.4]);
    show(sheet.build(), skin({ ...planks("old_linoleum_flooring_01"), roughness: 0.75 }, lino), lino, false);
    const panel = new GB(), way = fade(1958), geo = (cube(panel, [0.95, 0, Z - 0.03], [1.8, 2.05, Z], 1.1, [0.42, 0.36, 0.27]), [0.25, 0.85, 1.45].forEach((y) => cube(panel, [1.05, y, Z - 0.05], [1.7, y + 0.45, Z - 0.03], 1.1, [0.48, 0.41, 0.3])), panel.build());
    show(geo.translate(-0.95, 0, -Z), skin(white, way), way, true, door.leaf);
    door.leaf.position.set(0.95, 0, Z);
    root.add(door.leaf, door.plug);
  }

  const maps = new Map(), flat8 = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1), full = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), dress = (m, f, own = "") => {
    flat8.needsUpdate = full.needsUpdate = true;
    const k = m.name + f.born + own;
    if (!maps.has(k)) maps.set(k, skin({ map: m.map ?? full, normalMap: m.normalMap ?? flat8, roughnessMap: m.roughnessMap ?? full, metalnessMap: m.roughnessMap ?? full, aoMap: m.roughnessMap ?? full, roughness: m.roughnessMap ? 1 : 0.5, metalness: m.roughnessMap ? 1 : 0, ...SHINE[m.name] && { emissive: new THREE.Color(...SHINE[m.name]) } }, f));
    return maps.get(k);
  };
  const item = (id, at, ry = 0, s = 1, born = 1990, { from = part[id], tint, only, rx = 0, rz = 0, to = root, f = fade(born) } = {}) => {
    const g = new THREE.Group();
    g.applyMatrix4(mat4(at, ry, s, rx, rz));
    for (const { mat, geo } of from ? flatten(from) : []) {
      if (only && !only.test(mat.name)) continue;
      if (tint) for (let i = 0, c = geo.attributes.color; i < c.count; i++) c.setXYZ(i, ...tint);
      show(geo, dress(mat, f, SHINE[mat.name] ? at.join() : ""), f, !/glass|light$/.test(mat.name), g).name = mat.name;
    }
    to.add(g);
    return { g, f };
  };
  item("wooden_table_02", [0, 0, -1.62], 0, [1.25, 1, 0.92], 1978);
  item("painted_wooden_cabinet", [2.11, 0, -0.3], -PI / 2, [0.94, 0.78, 0.8], 1955, { tint: [0.75, 0.72, 0.64] });
  item("television_02", [2.14, 0.921, -0.46], -PI / 2 - 0.12, 1.04, 1986);
  item("plastic_monobloc_chair_01", [-1.12, 0, -1.08], 0.75, 0.94, 1994).g.userData.prop = "chair";
  item("plastic_thermos", [0.6, 0.8, -1.82], 2.3, 0.86, 1988);
  item("round_spectacles", [0.52, 0.822, -1.66], 2.5, 1, 1968);
  item("standing_picture_frame_01", [2.12, 0.921, -0.1], PI - 0.3, 0.9, 1996, { only: /_01$/ });
  item("sungka_board", [-2.398, 1.42, 0.86], PI / 2, 1.1, 1890, { rx: PI / 2 });
  item("hanging_picture_frame_02", [-2.4, 1.66, -0.56], PI / 2, 0.82, 1998, { only: /_02$/ });
  item("hanging_picture_frame_03", [-2.4, 1.68, 0.1], PI / 2, 0.94, 1927, { only: /_03$/ });
  item("vintage_oil_lamp", [2.16, 0.921, 0.12], 0.6, 0.56, 1896, { only: /lamp$|glass$/ });
  item("desk_lamp_arm_01", [-0.5, 0.8, -1.93], -2.18, 0.76, 1965);
  item("mounted_fluorescent_lights", [-2.395, 1.98, -0.25], PI / 2, [1.35, 1.5, 1.5], 1972, { rx: -PI / 2 });
  const hub = new THREE.Group(), fanFade = fade(1983), base = new THREE.Group();
  for (const [k, to] of [["ceiling_fan_blades", hub], ["ceiling_fan", base]]) {
    const node = part.ceiling_fan.children.find((c) => k.endsWith("blades") ? /blades/.test(c.name) : !/blades/.test(c.name));
    for (const { mat, geo } of flatten(node)) show(geo, dress(mat, fanFade), fanFade, true, to);
  }
  const fan = new THREE.Group().add(hub, base);
  fan.position.set(0, H, 0.28);
  fan.scale.setScalar(0.92);
  root.add(fan);
  const clock = item("wall_clock", [-1.62, 2, -2.198], 0, 1.05, 2005, { from: null }), hands = {};
  for (const c of part.wall_clock.children) {
    const g = new THREE.Group();
    for (const { mat, geo } of flatten(c)) show(geo, dress(mat, clock.f), clock.f, false, g);
    hands[/minute/.test(c.name) ? "minute" : /second/.test(c.name) ? "second" : /hour/.test(c.name) ? "hour" : "face"] = g;
    clock.g.add(g);
  }

  const card = (w, h, map, at, ry, born, o = {}) => {
    const f = fade(born), g = new THREE.PlaneGeometry(w, h);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    const m = show(g, skin({ map, roughness: 0.8, ...o }, f), f, false);
    m.position.set(...at);
    m.rotation.y = ry;
    return { m, f };
  };
  const faces = [card(0.5, 0.29, null, [-2.391, 1.635, -0.559], PI / 2, 1998), card(0.236, 0.33, null, [-2.392, 1.677, 0.1], PI / 2, 1927)];
  card(0.42, 0.56, paint(420, 560, (g, w, h) => {
    g.fillStyle = "#efe9da";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#a3271d";
    g.fillRect(0, 0, w, 128);
    g.fillStyle = "#fff7e4";
    g.textAlign = "center";
    g.font = "700 60px Georgia,serif";
    g.fillText("OGOS", w / 2, 66);
    g.font = "600 36px Georgia,serif";
    g.fillText("2026", w / 2, 108);
    const days = ["A", "I", "S", "R", "K", "J", "S"];
    for (let i = 0; i < 7; i++) {
      g.font = "700 24px system-ui,sans-serif";
      g.fillStyle = i ? "#3a332b" : "#a3271d";
      g.fillText(days[i], 42 + i * 56, 168);
    }
    for (let d = 1; d <= 31; d++) {
      const k = d + 5, x = 42 + k % 7 * 56, y = 216 + floor(k / 7) * 56;
      g.font = "600 32px Georgia,serif";
      g.fillStyle = k % 7 ? "#2b2620" : "#a3271d";
      g.fillText(d, x, y);
      if (d !== 24) continue;
      g.strokeStyle = "#a3271d";
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(x, y - 11, 24, 21, 0.2, 0, 7);
      g.stroke();
    }
    g.fillStyle = "#6d6455";
    g.font = "500 20px system-ui,sans-serif";
    g.fillText("Kedai Runcit Pak Mat · Kg. Baru", w / 2, 542);
  }), [1.62, 1.6, -2.185], 0, 2025);

  const cloth = new THREE.PlaneGeometry(1, 1, 46, 52), CP = cloth.attributes.position, flat = [];
  cloth.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(CP.count * 3).fill(1), 3));
  for (let i = 0; i < CP.count; i++) flat.push([CP.getX(i) * 0.66, CP.getY(i) * 0.54]);
  const silk = fade(1949), wrap = show(cloth, skin({ color: new THREE.Color(0.86, 0.5, 0.045), roughness: 0.52, normalMap: surface("hessian_230", "nor_gl"), normalScale: new THREE.Vector2(0.25, 0.25) }, silk), silk);
  wrap.position.set(0, ROOM.desk + 0.003, ROOM.lay);
  for (let i = 0, U = cloth.attributes.uv; i < U.count; i++) U.setXY(i, U.getX(i) * 7, U.getY(i) * 6);
  const HINGE = 0.075, open = (t) => {
    const flaps = [ss(0.12, 0.72, t), ss(0.4, 1, t)];
    for (let i = 0; i < CP.count; i++) {
      const [x, z] = flat[i], side = z > 0 ? 1 : 0, s = abs(z) - HINGE, k = 1 - flaps[side], ang = 2.98 * k, R = 0.02 + 0.03 * (1 - k), ridge = 0.044 * Math.exp(-((x - 0.15) ** 2) / 0.0075) + 0.026;
      let q = abs(z), y = 0;
      if (s > 0) {
        const bend = ang * R;
        if (s < bend) q = HINGE + R * sin(s / R), y = R * (1 - cos(s / R));
        else q = HINGE + R * sin(ang) + (s - bend) * cos(ang), y = R * (1 - cos(ang)) + (s - bend) * sin(ang);
        const over = ridge * Math.exp(-(q * q) / 0.0042) + 0.004 + 0.003 * side;
        y += (over - y) * ss(0.82, 1, k);
      }
      const crease = 0.0028 * (sin(x * 31 + z * 17) + sin(z * 43 - x * 11 + side * 2)) * (0.35 + 0.65 * ss(0.05, 0.16, abs(z) + abs(x) * 0.4));
      CP.setXYZ(i, x + 0.004 * sin(z * 40), max(0.0012, y + crease + 0.002), (z > 0 ? 1 : -1) * q);
    }
    CP.needsUpdate = true;
    cloth.computeVertexNormals();
    return flaps;
  };
  open(0);

  const phone = new THREE.Group(), shell = fade(2024, 0.4);
  {
    const gb = new GB(), g = new THREE.BoxGeometry(0.074, 0.008, 0.156, 1, 1, 1);
    gb.add(g, mat4([0, 0.004, 0]), { tint: [0.02, 0.022, 0.026] });
    show(gb.build(), skin({ roughness: 0.25 }, shell), shell, true, phone);
    phone.position.set(0.47, ROOM.desk, -1.42);
    phone.rotation.y = -0.3;
    root.add(phone);
  }
  const screen = (draw) => {
    const t = paint(360, 780, draw), m = new THREE.MeshBasicMaterial({ map: t, fog: false, transparent: true });
    if (phone.screen) {
      phone.screen.material.map.dispose();
      phone.screen.material.map = t;
      return;
    }
    const o = phone.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.069, 0.15), m);
    o.rotation.x = -PI / 2;
    o.position.y = 0.0086;
    m.color.setScalar(0.9);
    phone.add(o);
  };

  {
    const cap = fade(1975), g = new THREE.CylinderGeometry(0.078, 0.092, 0.1, 40, 1), top = new THREE.SphereGeometry(0.078, 40, 6, 0, 7, 0, PI / 2), gb = new GB();
    gb.add(g, mat4([0, 0.05, 0], 0, [1, 1, 1.26]), { tint: [0.012, 0.012, 0.014] });
    gb.add(top, mat4([0, 0.1, 0], 0, [1, 0.12, 1.26]), { tint: [0.014, 0.014, 0.017] });
    const o = show(gb.build(), skin({ roughness: 0.92 }, cap), cap);
    o.position.set(2.1, 0.921, -0.93 + 0.12);
    o.rotation.y = 0.5;
  }
  const curtain = fade(1991);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.4, 1.36, 40, 10), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), v = 0.5 - P.getY(i) / 1.36, tie = 1 - 0.46 * ss(0.15, 0.62, v) + 0.16 * ss(0.68, 1, v);
      P.setXYZ(i, s * (1.12 - (0.2 + x * s) * tie * 0.98 + 0.06), P.getY(i) + 1.6, -Z + 0.1 + 0.022 * sin(x * 95 + v * 2) * (0.7 + v * 0.5));
    }
    g.computeVertexNormals();
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
    show(g, skin({ color: new THREE.Color(0.5, 0.43, 0.33), roughness: 0.95 }, curtain), curtain);
  }
  {
    const rod = new GB();
    rod.add(new THREE.CylinderGeometry(0.011, 0.011, 2.6, 8), mat4([0, 2.3, -Z + 0.1], 0, 1, 0, PI / 2), { tint: [0.5, 0.36, 0.14] });
    show(rod.build(), skin({ roughness: 0.4, metalness: 0.8 }, curtain), curtain);
  }
  if (vase) {
    const o = new THREE.InstancedMesh(vase.geo, vase.mat, 1);
    o.setMatrixAt(0, mat4([2.12, 0.921, 0.42], 1, 0.6));
    o.setColorAt(0, new THREE.Color(1, 1, 1));
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    root.add(o);
  }

  const city = [], r = rng(26), layer = (z, w, h, y, born, map, power, { x = 0, died = 9e3, times = 1, blend } = {}) => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, ...blend && { blending: blend } }), g = new THREE.PlaneGeometry(w, h, max(1, Math.round(w / -z * 12)), 1), P = g.attributes.position, o = new THREE.Mesh(g, m);
    for (let i = 0; i < P.count; i++) {
      const a = (P.getX(i) + x) / -z;
      P.setXYZ(i, sin(a) * -z, P.getY(i), cos(a) * z);
    }
    map.wrapS = THREE.RepeatWrapping;
    map.repeat.x = times;
    m.color.setScalar(power);
    o.position.y = y;
    o.renderOrder = z;
    o.frustumCulled = false;
    root.add(o);
    city.push({ o, m, born, end: min(2026, born + 3 + (2026 - born) * 0.06), died, power });
    return city.at(-1);
  };
  const windows = (g, x, y, w, h, nx, ny, on, tones) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() < on) {
      g.fillStyle = `rgba(${tones[floor(r() * tones.length)]},${0.35 + r() * 0.65})`;
      g.fillRect(x + (i + 0.22) * w / nx, y + (j + 0.25) * h / ny, w / nx * 0.56, h / ny * 0.5);
    }
  };
  const WARM = ["255,206,140", "255,226,180", "210,228,255", "255,190,120"];
  layer(-70, 440, 90, 18, -9e3, paint(16, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of [[0, "#04070d"], [0.35, "#08111c"], [0.58, "#122030"], [0.68, "#22303b"], [0.6835, "#0b131a"], [1, "#04080b"]]) s.addColorStop(k, c);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }), 1);
  const moon = layer(-69, 9, 9, 17, -9e3, paint(256, 256, (g) => {
    glow(g, 128, 128, 128, "150,175,205", 0.42);
    glow(g, 128, 128, 40, "225,232,238", 0.8);
    g.fillStyle = "#f3efe2";
    g.beginPath();
    g.arc(128, 128, 15, 0, 7);
    g.fill();
  }), 1, { x: -17, blend: THREE.AdditiveBlending });
  layer(-68, 320, 26, 11.5, 1950, paint(512, 64, (g, w, h) => {
    g.fillStyle = "rgba(70,44,34,.55)";
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, "rgba(60,38,34,0)");
    s.addColorStop(1, "rgba(120,72,44,.75)");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    for (const [x, c, a] of [[90, "255,150,80", 0.4], [256, "255,170,100", 0.6], [420, "190,140,255", 0.36]]) glow(g, x, h, 62, c, a);
  }), 0.8);
  const crown = (g, x, y, s) => {
    for (let i = 0; i < 9; i++) {
      const a = -0.3 + i / 8 * 3.7, l = 15 * s;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + cos(-a) * l * 0.7, y + sin(-a) * l * 0.8, x + cos(-a) * l, y + sin(-a) * l * 0.6 + 5 * s);
      g.stroke();
    }
  };
  layer(-56, 230, 14, 0.9, -9e3, paint(2048, 220, (g, w, h) => {
    const base = 118;
    g.fillStyle = "#070c10";
    g.strokeStyle = "#070c10";
    g.beginPath();
    g.moveTo(0, base);
    for (let x = 0; x <= w; x += 6) g.lineTo(x, base - 9 - 7 * abs(sin(x * 0.021)) - 6 * abs(sin(x * 0.057 + 1)) - 62 * Math.exp(-(((x - 830) / 120) ** 2)) - r() * 3);
    g.lineTo(w, base);
    g.fill();
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = base - 24 - r() * 22;
      if (abs(x - 830) < 130) continue;
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(x + 4, base);
      g.quadraticCurveTo(x + 3, y + 14, x, y);
      g.stroke();
      crown(g, x, y, 0.8 + r() * 0.5);
    }
    const s = g.createLinearGradient(0, base, 0, h);
    s.addColorStop(0, "#1b2832");
    s.addColorStop(0.12, "#101a22");
    s.addColorStop(1, "#050a0d");
    g.fillStyle = s;
    g.fillRect(0, base, w, h - base);
    for (let i = 0; i < 900; i++) {
      const y = base + r() ** 1.6 * (h - base), k = (y - base) / (h - base);
      g.fillStyle = `rgba(150,180,205,${(0.05 + r() * 0.12) * (1 - k * 0.6)})`;
      g.fillRect(r() * w, y, 6 + r() * 26, 1);
    }
    for (let i = 0; i < 260; i++) {
      const y = base + r() * (h - base) * 0.8, k = (y - base) / (h - base);
      g.fillStyle = `rgba(220,230,238,${0.35 * (1 - k)})`;
      g.fillRect(760 + (r() - 0.5) * (30 + k * 90), y, 4 + r() * 14, 1);
    }
  }), 1.2);
  const town = (n, h0, h1, on, tone) => paint(1024, 90, (g, w, h) => {
    for (let x = 10; x < w - 40;) {
      const a = 20 + r() * n, b = h0 + r() * h1;
      g.fillStyle = "#0a0d11";
      g.fillRect(x, h - b, a, b);
      g.beginPath();
      g.moveTo(x - 3, h - b);
      g.lineTo(x + a / 2, h - b - a * 0.32);
      g.lineTo(x + a + 3, h - b);
      g.fill();
      windows(g, x + 2, h - b + 3, a - 4, b - 6, max(2, floor(a / 8)), 2, on, [tone]);
      if (r() < 0.3) glow(g, x + a / 2, h - b * 0.4, 12, tone, 0.6);
      x += a + (r() < 0.3 ? 18 + r() * 60 : 2);
    }
  });
  layer(-54, 170, 4.4, 2.3, 1652, town(26, 14, 16, 0.3, "255,190,110"), 1, { times: 2, died: 1990 });
  layer(-55, 6.6, 3.7, 6.5, 1566, paint(180, 100, (g, w, h) => {
    glow(g, 92, 78, 74, "255,190,120", 0.35);
    g.fillStyle = "#5d5143";
    g.beginPath();
    for (const [x, y] of [[30, 96], [30, 50], [52, 34], [118, 34], [118, 14], [142, 14], [142, 96]]) g.lineTo(x, y);
    g.fill();
    g.fillStyle = "#1a1512";
    for (const [x, y, a, b] of [[46, 56, 10, 20], [72, 50, 10, 24], [96, 56, 10, 20], [125, 26, 9, 14], [84, 78, 13, 20]]) g.fillRect(x, y, a, b);
  }), 0.62, { x: -21.2, died: 1990 });
  layer(-51, 62, 6, 2.2, 1512, paint(1024, 100, (g, w, h) => {
    g.fillStyle = "#4a4740";
    const top = (x) => 40 + (abs(x - 180) < 60 || abs(x - 830) < 66 ? -9 : 0) - (abs(x - 505) < 52 ? 30 : 0);
    for (let x = 60; x < w - 60; x += 2) g.fillRect(x, top(x) - (floor(x / 9) % 2 ? 5 : 0), 2, h);
    g.fillStyle = "#0b0d0f";
    for (let i = 0; i < 24; i++) g.fillRect(84 + i * 36, 62, 6, 5);
    g.fillRect(494, 62, 22, 38);
    for (const x of [130, 230, 494 - 26, 516 + 26, 780, 880]) {
      glow(g, x, 36, 26, "255,150,60", 0.9);
      glow(g, x, 36, 6, "255,225,160", 1);
    }
  }), 1.3, { x: 6, died: 1807 });
  const hull = (g, x, y, s, masts, flag) => {
    g.fillStyle = g.strokeStyle = "#06090c";
    g.beginPath();
    g.moveTo(x - 62 * s, y - 16 * s);
    g.quadraticCurveTo(x - 50 * s, y + 7 * s, x - 36 * s, y + 8 * s);
    g.lineTo(x + 38 * s, y + 8 * s);
    g.quadraticCurveTo(x + 56 * s, y + 4 * s, x + 62 * s, y - 12 * s);
    g.lineTo(x + 34 * s, y - 5 * s);
    g.lineTo(x - 28 * s, y - 5 * s);
    g.lineTo(x - 34 * s, y - 20 * s);
    g.fill();
    masts.forEach(([mx, mh, sail]) => {
      g.fillRect(x + (mx - 0.8) * s, y - mh * s, 1.8 * s, mh * s);
      g.fillStyle = "#11171b";
      for (let i = 0; i < sail; i++) g.fillRect(x + (mx - 14 + i * 2) * s, y - (mh - 6 - i * 24) * s, (28 - i * 4) * -1 * s + 56 * s - 28 * s, 18 * s);
      g.fillStyle = "#06090c";
    });
    for (const lx of [-52, 50]) glow(g, x + lx * s, y - 20 * s, 12 * s, "255,180,90", 1);
    if (flag) flag();
  };
  const fleet = (born, died, list, x) => layer(-40, 34, 7.5, 1.1, born, paint(1024, 226, (g) => {
    for (const [px, py, s, masts] of list) hull(g, px, py, s, masts);
  }), 1.25, { died, x });
  fleet(1641, 1796, [[260, 128, 1, [[-30, 86, 2], [2, 100, 3], [32, 84, 2]]], [760, 118, 0.66, [[-30, 86, 2], [2, 100, 3], [32, 84, 2]]]], 4);
  fleet(-9e3, 1640, [[330, 126, 0.92, [[-34, 74, 2], [0, 96, 2], [34, 70, 1]]], [820, 116, 0.5, [[-24, 70, 2], [14, 84, 2]]], [640, 114, 0.42, [[-24, 70, 2], [14, 84, 2]]]], -3);
  const blocks = paint(1100, 208, (g) => {
    for (const [x, y, a, b, n, m] of [[90, 74, 44, 134, 6, 22], [250, 52, 40, 156, 5, 26], [350, 96, 60, 112, 8, 16], [742, 60, 46, 148, 6, 25], [812, 98, 66, 110, 9, 14], [980, 66, 50, 142, 7, 20]]) {
      g.fillStyle = "#0e131b";
      g.fillRect(x, y, a, b);
      windows(g, x, y, a, b, n, m, 0.32, WARM);
      glow(g, x + a / 2, y, 7, "255,60,50", 1);
    }
  });
  for (const x of [0, 92, -92, 184]) layer(-60, 74, 14, 6.6, 2014, blocks, 1.1, { x });
  const towers = layer(-53, 7.4, 16.4, 6.4, 1998, paint(280, 620, (g, w, h) => {
    glow(g, 140, 330, 140, "190,215,255", 0.3);
    for (const x of [82, 198]) {
      const steel = g.createLinearGradient(x - 34, 0, x + 34, 0);
      for (const [k, c] of [[0, "#5d6b7c"], [0.45, "#f3f7ff"], [1, "#4f5b6b"]]) steel.addColorStop(k, c);
      for (const [half, y] of [[34, 250], [29, 196], [23, 156], [16, 124], [9, 98]]) {
        g.fillStyle = steel;
        g.fillRect(x - half, y, half * 2, h - y);
      }
      g.fillStyle = "#f3f7ff";
      g.fillRect(x - 2, 34, 4, 66);
      glow(g, x, 36, 12, "255,255,255", 0.9);
      g.fillStyle = "rgba(18,26,40,.62)";
      for (let y = 104; y < h; y += 7) g.fillRect(x - 34, y, 68, 3.4);
      windows(g, x - 32, 260, 64, h - 262, 9, 50, 0.3, ["255,240,205", "230,240,255"]);
    }
    g.fillStyle = "#dfe8f5";
    g.fillRect(114, 398, 52, 8);
    g.lineWidth = 3;
    g.strokeStyle = "#aebccd";
    g.beginPath();
    g.moveTo(116, 450);
    g.lineTo(140, 407);
    g.lineTo(164, 450);
    g.stroke();
  }), 1.05, { x: 7 });
  layer(-54, 3, 13.4, 5.6, 1995, paint(120, 536, (g, w, h) => {
    g.fillStyle = "#8d86a8";
    g.fillRect(55, 150, 10, h - 150);
    g.fillStyle = "#d7d2e6";
    g.fillRect(58, 20, 4, 90);
    glow(g, 60, 22, 10, "255,70,60", 1);
    g.fillStyle = "#efe4ff";
    g.beginPath();
    for (const [x, y] of [[50, 104], [70, 104], [88, 128], [84, 146], [66, 168], [54, 168], [36, 146], [32, 128]]) g.lineTo(x, y);
    g.fill();
    windows(g, 33, 126, 54, 18, 12, 2, 1, ["255,225,160"]);
    glow(g, 60, 134, 58, "190,120,255", 0.5);
  }), 1.2, { x: -9 });
  layer(-55, 4, 19, 7.5, 2023, paint(130, 620, (g, w, h) => {
    g.fillStyle = "#1a2636";
    g.beginPath();
    for (const [x, y] of [[62, 10], [66, 10], [70, 150], [94, 210], [104, h], [24, h], [34, 230], [58, 150]]) g.lineTo(x, y);
    g.fill();
    g.save();
    g.clip();
    windows(g, 24, 160, 80, h - 160, 10, 62, 0.42, ["200,225,255", "255,236,200"]);
    g.restore();
    g.strokeStyle = "rgba(190,220,255,.8)";
    g.lineWidth = 2;
    for (const line of [[[64, 10], [64, 150], [58, 230], [66, h]], [[64, 150], [94, 210], [104, h]]]) {
      g.beginPath();
      line.forEach((p) => g.lineTo(...p));
      g.stroke();
    }
    glow(g, 64, 12, 10, "255,70,60", 1);
  }), 1.1, { x: -17.5 });
  layer(-44, 276, 11.5, -1.6, 1985, paint(1460, 230, (g, w, h) => {
    const base = 112;
    for (let x = 0; x < w;) {
      const a = min(w - x, 30 + r() * 58), b = 16 + r() * r() * 46;
      g.fillStyle = ["#17161b", "#13161c", "#1b1717"][floor(r() * 3)];
      g.fillRect(x, base - b, a - 3, b);
      windows(g, x + 3, base - b + 4, a - 9, b - 10, max(2, floor(a / 11)), max(1, floor(b / 10)), 0.4, WARM);
      x += a;
    }
    const yard = g.createLinearGradient(0, base - 8, 0, h);
    yard.addColorStop(0, "#0c1210");
    yard.addColorStop(1, "#040605");
    g.fillStyle = yard;
    g.fillRect(0, base - 8, w, h);
    for (let row = 0; row < 5; row++) {
      const y = base + 2 + row * row * 5 + row * 6, s = 0.6 + row * 0.42;
      for (let x = 20 * r(); x < w - 60 * s;) {
        const a = (34 + r() * 26) * s, c = 10 * s + r() * 5;
        if (r() < 0.24) {
          g.fillStyle = "#07100b";
          for (let i = 0; i < 6; i++) {
            g.beginPath();
            g.arc(x + r() * a, y - r() * 16 * s, 7 * s, 0, 7);
            g.fill();
          }
        } else {
          g.fillStyle = "#0e0d0c";
          g.fillRect(x + 4 * s, y, a - 8 * s, 14 * s);
          if (r() < 0.6) windows(g, x + 6 * s, y + 1, a - 12 * s, 9 * s, 3, 1, 0.65, ["255,196,110", "255,220,160", "190,220,255"]);
          g.fillStyle = ["#2a2422", "#232a2e", "#33231d", "#1f2723"][floor(r() * 4)];
          g.beginPath();
          g.moveTo(x, y + 1);
          g.lineTo(x + a * 0.2, y - c);
          g.lineTo(x + a * 0.8, y - c);
          g.lineTo(x + a, y + 1);
          g.fill();
          g.strokeStyle = "rgba(170,190,205,.16)";
          g.lineWidth = 1;
          for (let i = 2; i < 9; i++) {
            g.beginPath();
            g.moveTo(x + a * (0.2 + 0.06 * i), y - c);
            g.lineTo(x + a * i / 10, y);
            g.stroke();
          }
        }
        x += a + 4 * s;
      }
      for (let i = 0; i < 5; i++) glow(g, r() * w, y + 3, 9 * s, "255,200,120", 0.75);
    }
  }), 1.35, { times: 3 });
  layer(-9, 26, 1.1, 0.28, 2003, paint(1040, 88, (g, w) => {
    g.strokeStyle = "#07090c";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(w, 14);
    g.moveTo(0, 40);
    g.lineTo(w, 40);
    g.stroke();
    for (let x = 6; x < w; x += 22) {
      g.fillStyle = "#07090c";
      g.fillRect(x, 14, x % 132 === 6 ? 9 : 3, 74);
    }
  }), 1, { times: 2 });
  const leaves = layer(-8, 15, 9.2, 2, -9e3, paint(1300, 800, (g, w, h) => {
    g.strokeStyle = "#030608";
    g.lineCap = "round";
    for (const [x, y, s, lean] of [[270, 285, 1.05, 0.1], [1050, 262, 1.15, -0.08]]) {
      g.lineWidth = 17 * s;
      g.beginPath();
      g.moveTo(x + lean * 520, h);
      g.quadraticCurveTo(x + lean * 90, y + 260 * s, x, y);
      g.stroke();
      for (let i = 0; i < 15; i++) {
        const a = -0.5 + i / 14 * 4.15, n = 54, len = (175 + r() * 60) * s, sag = 0.018 + r() * 0.014;
        let px = x, py = y, d = -a;
        for (let k = 0; k < n; k++) {
          const nx = px + cos(d) * len / n, ny = py + sin(d) * len / n, l = 52 * s * sin(PI * min(1, 0.1 + k / n * 0.92)) * (0.75 + r() * 0.5);
          g.lineWidth = 2.6 * s * (1 - k / n) + 0.8;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(nx, ny);
          g.stroke();
          g.lineWidth = 1.5 * s;
          for (const q of [-1, 1]) {
            const t = d + q * (0.75 + r() * 0.35);
            g.beginPath();
            g.moveTo(nx, ny);
            g.quadraticCurveTo(nx + cos(t) * l * 0.6, ny + sin(t) * l * 0.6, nx + cos(t) * l * 0.95, ny + sin(t) * l * 0.95 + l * 0.42);
            g.stroke();
          }
          px = nx;
          py = ny;
          d += (cos(d) > 0 ? 1 : -1) * sag * (0.5 + k / n * 1.6);
        }
      }
    }
  }), 1);
  const puff = paint(256, 128, (g, w, h) => {
    for (let i = 0; i < 60; i++) {
      const x = 40 + r() * (w - 80), y = 34 + r() * (h - 68), a = 20 + r() * 34 * (1 - abs(x / w - 0.5));
      glow(g, x, y, min(a, x, w - x, y, h - y), "210,222,224", 0.13);
    }
  });
  const mist = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ map: puff, transparent: true, depthWrite: false, fog: false, opacity: 0 }), o = new THREE.Mesh(new THREE.PlaneGeometry(9 + i * 1.6, 3.2 + i * 0.35), m), a = (i * 2.4) % 3.1 - 1.55, d = 4.5 + i * 1.7;
    o.position.set(sin(a) * d, 0.2 + (i % 3) * 0.5, -cos(a) * d);
    o.rotation.y = -a;
    o.renderOrder = 20 - i;
    root.add(o);
    return { o, m, a, d, go: 0.012 + 0.01 * (i % 4) };
  });
  const drops = (n, streak) => paint(512, 512, (g, w, h) => {
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, s = 0.8 + r() * r() * 3.6;
      if (streak) {
        const l = 40 + r() * 170, t = g.createLinearGradient(0, y - l, 0, y);
        t.addColorStop(0, "rgba(150,175,200,0)");
        t.addColorStop(1, "rgba(190,210,230,.4)");
        g.fillStyle = t;
        g.fillRect(x - s * 0.45, y - l, s * 0.9, l);
      }
      glow(g, x, y, s * 2.1, "210,225,240", 0.5);
      g.fillStyle = "rgba(255,246,230,.85)";
      g.fillRect(x - s * 0.35, y - s * 0.6, s * 0.5, s * 0.45);
    }
  });
  const glass = [drops(420, false), drops(46, true)].map((map, i) => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), o = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.22), m);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1.7, 1);
    m.color.setScalar(i ? 0.5 : 0.34);
    o.position.set(0, 1.59, -Z - 0.026 - i * 0.002);
    o.renderOrder = 5 + i;
    root.add(o);
    return { o, m, map, k: i ? 0.5 : 0.34 };
  });
  const more = [], rooms = buildRooms({ skin, show, item, cube, planks, paint, fade, faces: more, glass });
  const yard = buildYard({ planks, paint, layer, windows, glow, chair: flatten(part.plastic_monobloc_chair_01) });
  yard.towers = [towers, layer(-52, 11.6, 25.7, 11, 1998, towers.m.map, 1.05, { x: 7 })];
  rooms.fronts.forEach((o, i) => o.add(yard.doors[i].o));
  root.add(rooms, yard.root);
  return { root, rooms, yard, door, more, fades, city, glass, fan: hub, hands, faces, wrap, open, phone, screen, moon, mist, leaves, watch: part.digital_wrist_watch, dress, fade, show };
}
