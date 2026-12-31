import * as THREE from "three";
import { air } from "./hours.js";
import { wood as planks } from "./boat.js";
import { coarse } from "./lean.js";
import { catches, heading } from "./sail.js";
import { patch } from "./shading.js";
import { mix, ss, wrap } from "./sums.js";
import { banner, build, INBOARD, lampsOf, lantern, lela, oar, packs, pattern, rudder, Sail, SEAT, WATER, yoke } from "./vessel.js";
const { abs, cos, floor, hypot, max, min, PI, sin } = Math, V3 = THREE.Vector3;
const BACKLIT = `
#if NUM_DIR_LIGHTS > 0
 { float back=saturate(-dot(geometryNormal,directionalLights[0].direction)); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.,.80,.52)*back*.30; }
#endif
 reflectedLight.indirectSpecular*=.2; reflectedLight.directSpecular*=.3;
`;

function plain(from, over, { shade = 0.45, look = "", key, extra } = {}) {
  const m = Object.assign(from.clone(), { vertexColors: true, side: THREE.DoubleSide, ...over });
  patch(m, "plain", { shade, extra });
  const base = m.onBeforeCompile, name = m.customProgramCacheKey;
  m.onBeforeCompile = (s) => {
    base(s);
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vBoat;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBoat=position;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec3 vBoat;\nvoid main() {").replace("cav=1.;\n", "cav=1.;\n" + look);
  };
  m.customProgramCacheKey = () => name.call(m) + key;
  return m;
}
export function timber(S) {
  const { wall, thatch } = S.kit.mats, bare = new THREE.MeshStandardMaterial();
  return {
    wood: planks(S.deckMesh.children[0].material, 0.05),
    mats: plain(wall, { roughness: 0.92 }, { key: "mat", extra: BACKLIT, look: "{ vec4 a=texture2D(uNoise,vBoat.xy*.11+vBoat.z*.07), b=texture2D(uNoise,vBoat.yx*.53+.2); diffuseColor.rgb*=mix(.74,1.2,a.g)*mix(.86,1.12,b.r); }\n" }),
    roof: plain(thatch, { color: new THREE.Color(1.25, 1.02, 0.74) }, { key: "roof", look: "{ vec4 a=texture2D(uNoise,vBoat.xz*.33); diffuseColor.rgb*=mix(.7,1.2,a.g); }\n" }),
    band: plain(bare, { map: pattern(), roughness: 0.55 }, { key: "band", look: "{ vec4 a=texture2D(uNoise,vBoat.zy*vec2(.5,1.3)); diffuseColor.rgb*=mix(.62,1.12,a.g); }\n" }),
    brass: plain(bare, { metalness: 0.78, roughness: 0.5 }, { key: "brass", look: "{ vec4 a=texture2D(uNoise,vBoat.zy*2.1); roughnessFactor=mix(.36,.72,a.g); diffuseColor.rgb*=mix(.6,1.15,a.r); }\n" }),
    line: plain(bare, { roughness: 0.95 }, { key: "line" }),
    flag: plain(bare, { roughness: 0.9 }, { key: "flag", extra: BACKLIT }),
    glow: plain(bare, { roughness: 0.6, emissive: new THREE.Color(1, 0.42, 0.12) }, { key: "glow" })
  };
}

export async function warm(renderer, scene, o) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), was = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const done = renderer.compileAsync(o, new THREE.PerspectiveCamera(), scene);
  renderer.setRenderTarget(was);
  await done;
  target.dispose();
}

const FAR = 150, GONE = 900, HELD = 36;
export const TRIMS = { blue: { strake: [0.07, 0.13, 0.36], band: [24, 38, 92] }, green: { strake: [0.07, 0.25, 0.13], band: [20, 70, 42] }, black: { strake: [0.085, 0.075, 0.07], band: [30, 26, 25] }, white: { strake: [0.78, 0.72, 0.6], band: [198, 188, 164] } };
const twin = (m, over) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey }, over);
export function shipyard(S) {
  const M = timber(S), stock = new Map(), at = new V3(), to = new V3(), side = new V3(), up = new V3(), m4 = new THREE.Matrix4(), one = new V3(1, 1, 1), ball = new THREE.Sphere(), seen = new THREE.Frustum(), view = new THREE.Matrix4(), WHITE = new THREE.Color(1, 1, 1);
  const frame = (k, paint = "") => {
    if (stock.has(k.name + paint)) return stock.get(k.name + paint);
    const trim = TRIMS[paint], b = build(trim ? { ...k, wood: { ...k.wood, red: trim.strake } } : k), parts = [["wood", M.wood], ["mats", M.mats], ["roof", M.roof], ["band", trim ? twin(M.band, { map: pattern(trim.band) }) : M.band], ["lines", M.line]].filter(([n]) => b[n].i.length).map(([n, mat]) => ({ n, mat, full: b[n].build(), low: null })), made = { ...b, parts, rudder: rudder(k, b.f), oar: k.oars.length ? oar(k) : null };
    stock.set(k.name + paint, made);
    return made;
  };
  const arms = { barrel: lela(), yoke: yoke(), lamp: lantern() }, PACK = { sack: M.mats, basket: M.mats, bale: M.mats, crate: M.wood, bar: M.brass };
  const make = (k, paint = {}) => {
    const BIG = k.L > 14 ? 1.7 : 1.25;
    const d = frame(k), { f } = d, group = new THREE.Group(), fixed = [], solo = (geo, mat, cast = true, n = 1) => {
      const o = new THREE.InstancedMesh(geo, mat, n);
      for (let i = 0; i < n; i++) o.setMatrixAt(i, m4.identity()), o.setColorAt(i, WHITE);
      Object.assign(o, { castShadow: cast, receiveShadow: true, frustumCulled: false });
      group.add(o);
      return o;
    };
    group.rotation.order = "YXZ";
    group.userData.own = true;
    for (const p of d.parts) {
      const o = solo(p.full, p.mat, p.n !== "lines");
      if (p.n === "wood" && paint.hull) o.setColorAt(0, new THREE.Color(...paint.hull));
      fixed.push({ o, p });
    }
    const sails = k.masts.map((m) => {
      const s = new Sail(m, M.mats, M.wood, paint);
      s.turn.position.set(0, f.deck(m.z) + m.low, m.z + 0.24);
      group.add(s.turn);
      s.set(0, 0, 0, 0);
      return s;
    });
    const helm = solo(d.rudder.geo, M.wood, true, 2), flag = new THREE.Mesh(banner(), twin(M.flag, { color: new THREE.Color(...paint.flag ?? [0.62, 0.05, 0.03]) }));
    flag.position.set(0, d.masts[0].t + 0.05, k.masts[0].z);
    flag.frustumCulled = false;
    group.add(flag);
    const pegs = [-1, 1].flatMap((s) => k.oars.map((z) => ({ s, z, pin: new V3(s * (f.half(z) - 0.05), f.rail(z) + 0.1, z), seat: [s * (f.half(z + SEAT) - INBOARD), f.deck(z + SEAT), z + SEAT] })));
    const oars = d.oar && solo(d.oar, M.wood, true, pegs.length);
    const mounts = [...k.guns.flatMap((z) => [-1, 1].map((s) => ({ s, z, x: s * (f.half(z) - 0.04), y: f.rail(z) + 0.42 * BIG }))), ...k.chaser ? [{ s: 0, z: k.chaser, x: 0, y: f.rail(k.chaser) + 0.42 * BIG }] : []].map((g) => ({ ...g, yaw: g.s * PI / 2, pitch: 0.02, back: 0, wait: 0, on: true }));
    const barrels = mounts.length ? solo(arms.barrel, M.brass, true, mounts.length) : null, forks = mounts.length ? solo(arms.yoke, M.brass, false, mounts.length) : null;
    const lamps = lampsOf(k, f).map((l) => ({ at: new V3(...l), p: new V3(0, -99, 0), glow: 1.05, full: 19, power: 0, light: null, ry: 0, town: true, own: true }));
    const lit = lamps.length ? [solo(arms.lamp[0], M.wood, false, lamps.length), solo(arms.lamp[1], M.glow, false, lamps.length)] : [];
    const held = k.stow ? Object.fromEntries(Object.entries(packs()).map(([n, gb]) => [n, Object.assign(solo(gb.build(), PACK[n], true, HELD), { count: 0 })])) : {};
    const small = [oars, barrels, forks, flag, ...lit, ...Object.values(held), ...fixed.filter((q) => q.p.n === "lines").map((q) => q.o)].filter(Boolean);
    let pow = 0, swing = 0, near = true;
    const q0 = new THREE.Quaternion(), e0 = new THREE.Euler(0, 0, 0, "YXZ");
    const stroke = (phase) => {
      const c = cos(phase * 2 * PI), s = sin(phase * 2 * PI);
      return [0.77 + 0.09 * s, 0.42 + 0.2 * c];
    };
    return {
      k, f, group, sails, mounts, pegs, small, lamps, masts: d.masts, stroke,
      get pow() {
        return pow;
      },
      place(b, wind, clock, dt, { rowing = 0, phase = 0, cam = null, tatter = 0 } = {}) {
        group.position.set(b.x, WATER + b.y, b.z);
        group.rotation.set(b.pitch, b.hd + PI, b.roll);
        group.updateMatrixWorld(true);
        for (const l of lamps) l.p.copy(l.at).applyMatrix4(group.matrixWorld);
        let far = 0;
        if (cam) {
          far = hypot(cam.position.x - b.x, cam.position.z - b.z);
          ball.center.set(b.x, 3, b.z);
          ball.radius = k.L * 0.72;
          seen.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
          group.visible = far < min(GONE, 120 + 420 * air.reach) && seen.intersectsSphere(ball);
          const close = far < FAR;
          if (close !== near) {
            near = close;
            for (const { o, p } of fixed) o.geometry = near ? p.full : p.low ??= coarse(p.full, p.n === "wood" ? 0.13 : 0.1, 2);
            for (const o of small) o.visible = near;
          }
          if (!group.visible) return far;
        }
        const off = wrap(wind.to - heading(b.hd)), pull = catches(off) * wind.force, goal = max(-1.12, min(1.12, off * 0.5)), luff = b.sail > 0.15 ? max(0, 1 - pull * 1.7) : 0, belly = (0.2 + 0.95 * pull) * (abs(off) > 2.5 ? -0.35 : 1);
        for (const s of sails) {
          s.trim += (goal * min(1, b.sail * 1.6) - s.trim) * min(1, dt * 1.6);
          s.cant = s.trim * 0.27;
          s.tatter = tatter;
          if (b.sail !== s.was || b.sail > 0.03) s.set(ss(0, 1, b.sail), belly, luff, clock), s.was = b.sail;
          else s.turn.rotation.y = s.trim, s.tilt.rotation.z = s.cant;
        }
        const r = d.rudder;
        for (const [i, s] of [[0, -1], [1, 1]]) helm.setMatrixAt(i, m4.compose(at.set(s * r.x, 0, r.z), q0.setFromEuler(e0.set(r.rake, b.helm * 0.55, 0)), one.set(-s, 1, 1)));
        one.set(1, 1, 1);
        helm.instanceMatrix.needsUpdate = true;
        if (!near) return far;
        if (lit.length) {
          q0.setFromEuler(e0.set(-b.pitch * 0.8, 0, -b.roll * 0.8));
          lamps.forEach((l, i) => lit.forEach((o) => o.setMatrixAt(i, m4.compose(l.at, q0, one))));
          for (const o of lit) o.instanceMatrix.needsUpdate = true;
        }
        flag.rotation.y = off + PI + 0.16 * sin(clock * 2.6);
        const P = flag.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const u = -P.getZ(i) / 2.6;
          P.setX(i, 0.24 * u * sin(u * 7 - clock * 9) * (0.4 + wind.force * 0.6));
        }
        P.needsUpdate = true;
        pow += (rowing - pow) * min(1, dt * 2.4);
        if (oars) {
          const [hy, hz] = stroke(phase), w = ss(0.05, 0.95, pow);
          pegs.forEach(({ s, pin, seat }, i) => {
            to.set(seat[0], seat[1] + mix(0.62, hy, w), seat[2] - hz);
            at.subVectors(pin, to).normalize();
            const fore = k.gap && pin.z > k.gap[0] ? 1 : -1;
            side.set(s * (0.03 - 0.02 * abs(pin.z) * (fore > 0 ? 1 : 0.5)), 0.05, fore).normalize();
            at.lerpVectors(side, at, w).normalize();
            up.set(0, 1, 0);
            side.crossVectors(up, at).normalize();
            up.crossVectors(at, side);
            m4.makeBasis(side, up, at).setPosition(pin.x + s * 0.06 * (1 - w), pin.y + 0.05 * (1 - w), pin.z - fore * (1 - w) * 0.35);
            oars.setMatrixAt(i, m4);
          });
          oars.instanceMatrix.needsUpdate = true;
        }
        if (barrels) {
          mounts.forEach((g, i) => {
            g.back = max(0, g.back - dt * 2.2);
            const c = cos(g.pitch), dx = sin(g.yaw) * c, dy = sin(g.pitch), dz = cos(g.yaw) * c;
            at.set(g.x - dx * g.back * 0.2, g.y - dy * g.back * 0.2 + g.back * 0.03, g.z - dz * g.back * 0.2);
            q0.setFromEuler(e0.set(-g.pitch - g.back * 0.12, g.yaw, 0));
            const size = g.on ? BIG : 0;
            barrels.setMatrixAt(i, m4.compose(at, q0, one.setScalar(size)));
            forks.setMatrixAt(i, m4.compose(at.set(g.x, g.y, g.z), q0.setFromEuler(e0.set(0, g.yaw, 0)), one.setScalar(size)));
            one.setScalar(1);
          });
          barrels.instanceMatrix.needsUpdate = forks.instanceMatrix.needsUpdate = true;
        }
        swing += dt;
        return far;
      },
      dress({ sail, trim = "", flag: dye }) {
        const next = frame(k, trim);
        for (const s of sails) s.dye(sail);
        flag.material.color.setRGB(...dye);
        fixed.forEach((q, i) => {
          const p = q.p = next.parts[i];
          q.o.material = p.mat;
          q.o.geometry = near ? p.full : p.low ??= coarse(p.full, p.n === "wood" ? 0.13 : 0.1, 2);
        });
        helm.geometry = next.rudder.geo;
      },
      stow(list) {
        const [z0, x0] = k.stow, all = Object.values(held), tint = new THREE.Color();
        for (const o of all) o.count = 0;
        list.slice(0, HELD).forEach(({ pack, dye }, i) => {
          const layer = floor(i / 12), c = i % 12, z = z0 + floor(c / 2) * 0.54, o = held[pack];
          o.setMatrixAt(o.count, m4.compose(at.set(x0 - (c % 2) * 0.52, f.deck(z) + layer * 0.31, z), q0.setFromEuler(e0.set(0, ((i * 7) % 5 - 2) * 0.05, 0)), one));
          o.setColorAt(o.count++, tint.setRGB(...dye));
        });
        for (const o of all) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
        return Math.ceil(min(HELD, list.length) / 12) * 0.31;
      }
    };
  };
  return { M, make, frame, step: () => M.glow.emissiveIntensity = 0.1 + 2.6 * air.lamp };
}
