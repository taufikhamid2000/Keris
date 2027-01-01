import * as THREE from "three";
import { stout } from "./camera.js";
import { air } from "./hours.js";
import { ELEPHANT, HORSE, elephantBody, horseBody, mix, ss, walker, wrap } from "./gait.js";
import { rider } from "./rider.js";
import { LAMPS } from "./scene.js";
import { COMMON, G, patch } from "./shading.js";
import { loadSteed, mist } from "./steeds.js";
import { approach } from "./siul.js";
import { say } from "./words.js";
import { loud, taste } from "./taste.js";
import { route, trot } from "./jalan.js";
const { sin, cos, abs, min, max, hypot, sign, atan2, PI } = Math, V3 = THREE.Vector3, WATER = -1.45, NEAR = 46, FETCH = 62;

export const HOMES = { horse: [-8.6, -32.2, 0.75], elephant: [-21, -104.5, 0.6] };

const KIT = {
  horse: { spec: HORSE, body: horseBody, ask: "Ride the horse", side: 0.62, boom: 3.7, eye: 2.25, reach: 1.5, rise: 0.95, blame: 1 },
  elephant: { spec: ELEPHANT, body: elephantBody, ask: "Ride the elephant", side: 1.15, boom: 6.6, eye: 4.05, reach: 2.1, rise: 1.5, blame: 3 }
};

function push(s, x, z, r) {
  const dx = x - s.x, dz = z - s.z;
  if (s.r != null) {
    const d = hypot(dx, dz) || 1e-6, k = s.r + r - d;
    return k > 0 ? [dx / d * k, dz / d * k] : null;
  }
  const c = cos(s.a), b = sin(s.a), u = dx * c - dz * b, v = dx * b + dz * c, du = abs(u) - s.hx, dv = abs(v) - s.hz;
  if (du >= r || dv >= r) return null;
  let a = 0, h = 0;
  if (du > 0 && dv > 0) {
    const d = hypot(du, dv);
    if (d >= r) return null;
    a = sign(u) * du / d * (r - d);
    h = sign(v) * dv / d * (r - d);
  } else if (du > dv) a = (sign(u) || 1) * (r - du);
  else h = (sign(v) || 1) * (r - dv);
  return [a * c + h * b, -a * b + h * c];
}

function terrain(world) {
  const inside = (f, x, z, r = 0) => x > f.x0 - r && x < f.x1 + r && z > f.z0 - r && z < f.z1 + r, planks = (f) => !f.at && f.z1 > -20, slim = (f) => min(f.x1 - f.x0, f.z1 - f.z0) < 3;
  const tiles = new Map();
  let seen = "";
  const tile = (x, z) => {
    const now = world.floors.length + "/" + world.roofs.length + "/" + world.version;
    if (now !== seen || tiles.size > 500) tiles.clear(), seen = now;
    const i = Math.floor(x / 8), j = Math.floor(z / 8), k = i * 8192 + j, over = (f) => f.x1 >= i * 8 && f.x0 <= i * 8 + 8 && f.z1 >= j * 8 && f.z0 <= j * 8 + 8;
    let t = tiles.get(k);
    if (!t) tiles.set(k, t = { floors: world.floors.filter(over), roofs: world.roofs.filter(over) });
    return t;
  };
  const floor = (x, z, y) => {
    let best = -Infinity;
    for (const f of tile(x, z).floors) {
      if (planks(f) || slim(f) || !inside(f, x, z)) continue;
      const h = f.at ? f.at(x, z) : f.y;
      if (h > best && h < y + 0.6) best = h;
    }
    return best;
  };
  const block = (f) => ({ x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2, hx: (f.x1 - f.x0) / 2, hz: (f.z1 - f.z0) / 2, a: 0 });
  const around = (s, spec) => {
    const out = [], far = 5, lo = s.y + 0.2, hi = s.y + spec.tall;
    for (const o of [...world.boxes, ...world.circles]) if (o.y0 < hi && o.y1 > lo && !s.circles.includes(o) && hypot(max(0, abs(o.x - s.x) - (o.r ?? hypot(o.hx, o.hz))), max(0, abs(o.z - s.z) - (o.r ?? hypot(o.hx, o.hz)))) < far) out.push(o);
    for (const f of world.floors) if (planks(f) && inside(f, s.x, s.z, far)) out.push(block(f));
    return out;
  };
  const under = (x, z, y, tall) => tile(x, z).floors.some((f) => {
    if (planks(f) || !inside(f, x, z)) return false;
    const h = f.at ? f.at(x, z) : f.y;
    return h > y + (slim(f) ? 0.2 : 0.75) && h < y + tall;
  }) || tile(x, z).roofs.some((f) => {
    const h = inside(f, x, z) ? f.h(x, z) : -Infinity;
    return h > y + 0.75 && h < y + tall + 0.1;
  });
  const outside = (x, z) => !!world.sanctuary?.some((f) => inside(f, x, z));
  const bad = (x, z, y, d, { wade, tall }) => {
    if (under(x, z, y, tall) || outside(x, z)) return true;
    const h = floor(x, z, y + abs(d) * 0.5);
    return !(h > WATER - wade) || abs(h - y) > 0.3 + abs(d) * 0.5;
  };
  const settle = (s, spec, near, still) => {
    let most = 0;
    for (let i = still ? 9 : 0; i < 10; i++) {
      most = 0;
      for (const [d, r] of spec.shape) {
        const ax = sin(s.yaw) * d, az = cos(s.yaw) * d;
        const shove = (p) => {
          if (!p) return;
          most = max(most, hypot(...p));
          if (still) return;
          s.x += p[0];
          s.z += p[1];
          s.yaw += (az * p[0] - ax * p[1]) / (d * d + 1.2);
        };
        for (const o of near) shove(push(o, s.x + ax, s.z + az, r));
        let px = 0, pz = 0, n = 0;
        for (let k = 0; k < 8; k++) {
          const dx = cos(k * PI / 4), dz = sin(k * PI / 4);
          if (bad(s.x + ax + dx * r * 0.7, s.z + az + dz * r * 0.7, s.y, d, spec)) px -= dx, pz -= dz, n++;
        }
        if (n) shove([px / n * 0.1 || 0.03, pz / n * 0.1]);
      }
      if (most < 0.004) break;
    }
    return most;
  };
  const free = (s, spec, was, near) => {
    const slack = max(0.02, settle(was, spec, near, true)) + 1e-6, { x, z, yaw } = s;
    settle(s, spec, near);
    if (settle(s, spec, near, true) <= slack) return true;
    Object.assign(s, { x, z, yaw });
    return settle(s, spec, near, true) <= slack;
  };
  const soil = (x, z) => tile(x, z).floors.reduce((h, f) => f.at && inside(f, x, z) ? max(h, f.at(x, z)) : h, -Infinity);
  const clear = (x, z, y, { wade, tall }) => y > WATER - wade * 0.8 && !under(x, z, y, tall) && !outside(x, z);
  return { floor, around, free, soil, clear };
}

function shadow(steed, floor, size) {
  const N = 22, geo = new THREE.PlaneGeometry(size, size, N, N).rotateX(-PI / 2), P = geo.attributes.position, flat = P.array.slice(), names = steed.legs, n = 3 + names.length * 2;
  const u = { ...G, uA: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: n }, () => new V3()) }, uLa: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uSize: { value: size / 2 }, uMid: { value: new V3() } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: u,
    vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 vP; uniform vec4 uA[${n}]; uniform vec3 uB[${n}]; uniform vec4 uLa[2]; uniform float uSize; uniform vec3 uMid;${COMMON}
float cap(vec3 ro, vec3 rd, vec3 a, vec3 b, float r, float k, float tm){ vec3 ba=b-a, oa=ro-a; float od=dot(oa,rd), db=dot(rd,ba), bb=dot(ba,ba), ob=dot(oa,ba); vec2 t=vec2(-od*bb+db*ob,ob-od*db)/max(bb-db*db,1e-4); t.x=clamp(t.x,.0001,tm); t.y=clamp(t.y,0.,1.); float d=length(a+ba*t.y-ro-rd*t.x)-r; float s=clamp(k*d/t.x+.5,0.,1.); return s*s*(3.-2.*s); }
void main(){ float open=1., keep=1.; vec3 p=vP+vec3(0.,.02,0.);
 for(int i=0;i<${n};i++){ vec3 ba=uB[i]-uA[i].xyz, q=p-uA[i].xyz; q-=ba*clamp(dot(q,ba)/max(dot(ba,ba),1e-4),0.,1.); float r=uA[i].w, d=max(length(q),r); open*=1.-.8*pow(r/d,2.)*clamp(-q.y/d*1.1+.15,0.,1.); }
 float dark=.75*(1.-open);
 for(int k=0;k<2;k++){ vec3 l=uLa[k].xyz-p; float m=length(l), s=1.; for(int i=0;i<${n};i++) s*=cap(p,l/m,uA[i].xyz,uB[i],uA[i].w,7.,m); keep*=1.-uLa[k].w*(1.-s); }
 float a=1.-(1.-dark)*keep; a*=smoothstep(uSize,uSize*.7,length(vP.xz-uMid.xz)); float l=length(vP-cameraPosition); a*=exp(-fogTau(uFogCamY,vP.y,l)); gl_FragColor=vec4(0.,0.,0.,a*.9); }`
  }));
  mesh.frustumCulled = false;
  const b = steed.bone, big = steed.legs[0].home.x > 0.2, spans = big ? [["hips", [0, 1.85, -0.9], "chest", [0, 1.85, 0.6], 0.72], ["head", [0, 2.4, 1.5], "t2", [0, 1.75, 2.06], 0.3], ["t3", [0, 1.5, 2.12], "t7", [0, 0.3, 2.2], 0.11]] : [["hips", [0, 1.12, -0.45], "chest", [0, 1.12, 0.35], 0.26], ["chest", [0, 1.2, 0.45], "neck3", [0, 1.62, 0.92], 0.13], ["head", [0, 1.7, 1.0], "head", [0, 1.35, 1.33], 0.09]], v = new V3();
  const at = (k, p, out) => b[k].localToWorld(v.set(...p).sub(b[k].rest)) && out.set(v.x, v.y, v.z, out.w);
  let px = 1e9, pz = 1e9, best = [];
  const update = () => {
    const { x, y, z } = steed;
    spans.forEach(([k, p, j, q, r], i) => {
      u.uA.value[i].w = r;
      at(k, p, u.uA.value[i]);
      at(j, q, u.uB.value[i]);
    });
    names.forEach((l, i) => {
      const [t0, t1] = big ? [2, l.joints.length - 1] : [l.fore ? 2 : 1, l.joints.length - 1], mid = l.joints[big ? t0 : t0 + 1], k = 3 + i * 2;
      l.joints[big ? t0 - 1 : t0].getWorldPosition(v);
      u.uA.value[k].set(v.x, v.y, v.z, big ? 0.2 : 0.055);
      u.uB.value[k].copy(mid.getWorldPosition(v));
      u.uA.value[k + 1].set(v.x, v.y, v.z, big ? 0.17 : 0.03);
      u.uB.value[k + 1].copy(l.joints[t1].getWorldPosition(v)).y -= big ? 0.1 : 0.03;
    });
    best = LAMPS.filter((l) => l.light && l.power > 0).map((l) => [l, l.power / (l.p.distanceToSquared(v.set(x, y + 0.6, z)) + 0.5)]).sort((a, c) => c[1] - a[1]);
    const all = best.reduce((a, c) => a + c[1], 0) + 0.12;
    for (const i of [0, 1]) best[i] ? u.uLa.value[i].set(best[i][0].p.x, best[i][0].p.y, best[i][0].p.z, best[i][1] / all) : u.uLa.value[i].set(0, 99, 0, 0);
    u.uMid.value.set(x, y, z);
    if (hypot(x - px, z - pz) < 0.02) return;
    px = x;
    pz = z;
    for (let i = 0; i < P.count; i++) {
      const wx = flat[i * 3] + x, wz = flat[i * 3 + 2] + z, h = floor(wx, wz, y);
      P.setXYZ(i, wx, (Number.isFinite(h) ? h : y - 3) + 0.012, wz);
    }
    P.needsUpdate = true;
  };
  return { mesh, update };
}

function reins(steed) {
  const N = 14, K = 5, pos = new Float32Array(2 * (N + 1) * K * 3), nor = new Float32Array(pos.length), idx = [], geo = new THREE.BufferGeometry();
  for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
    const o = s * (N + 1) * K, a = o + i * K + k, b = o + i * K + (k + 1) % K;
    idx.push(a, b, a + K, b, b + K, a + K);
  }
  for (const [k, a] of [["position", pos], ["normal", nor]]) geo.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.06, 0.028, 0.015), roughness: 0.55, side: THREE.DoubleSide }), "plain", { shade: 0.32 })), a = new V3(), b = new V3(), p = new V3(), q = new V3(), t = new V3(), u = new V3(), w = new V3(), neck = new V3();
  mesh.frustumCulled = false;
  const bit = steed.marks.bit, head = steed.bone.head, chest = steed.bone.neck1;
  const update = (hands) => {
    [1, -1].forEach((s, h) => {
      head.localToWorld(a.set(bit[0] * s, bit[1], bit[2]).sub(head.rest));
      if (hands) b.copy(hands[h]);
      else steed.bone.spine.localToWorld(b.set(0.02 * s, 1.5, 0.255).sub(steed.bone.spine.rest));
      const d = a.distanceTo(b), slack = hands ? 0.05 + 0.12 * (1 - min(1, steed.speed / 4)) : max(0.02, 0.34 * (1.35 - d)), at = (k, out) => {
        out.lerpVectors(a, b, k);
        out.y -= slack * 4 * k * (1 - k) * (0.8 + 0.2 * k);
        chest.worldToLocal(neck.copy(out)).add(chest.rest);
        const near = max(0, sin(PI * min(1, k * 1.15))), side = 0.135 * near;
        if (neck.x * s < side) neck.x = side * s;
        return chest.localToWorld(out.copy(neck.sub(chest.rest)));
      };
      for (let i = 0; i <= N; i++) {
        at(i / N, p);
        t.subVectors(at(min(1, i / N + 0.02), q), at(max(0, i / N - 0.02), w)).normalize();
        u.set(0, 1, 0).cross(t).normalize();
        w.crossVectors(t, u);
        for (let k = 0; k < K; k++) {
          const g = k / K * 2 * PI, o = (h * (N + 1) * K + i * K + k) * 3, x = cos(g), y = sin(g);
          nor.set([u.x * x + w.x * y, u.y * x + w.y * y, u.z * x + w.z * y], o);
          pos.set([p.x + nor[o] * 0.0055, p.y + nor[o + 1] * 0.0105, p.z + nor[o + 2] * 0.0055], o);
        }
      }
    });
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  };
  return { mesh, update };
}

function hooves() {
  let ctx, hiss;
  const wake = () => {
    if (!ctx && window.AudioContext) {
      ctx = new AudioContext();
      hiss = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      hiss.getChannelData(0).forEach((_, i, a) => a[i] = (Math.random() * 2 - 1) * (1 - i / a.length));
    }
    if (ctx?.state === "suspended" && !document.hidden) ctx.resume();
  };
  return (force, big, far) => {
    wake();
    if (!loud() || ctx?.state !== "running") return;
    const t = ctx.currentTime, gain = 0.34 * loud() * force / (1 + far * far * 0.05), o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), k = ctx.createGain();
    o.frequency.setValueAtTime(big ? 62 : 118, t);
    o.frequency.exponentialRampToValueAtTime(big ? 34 : 56, t + 0.12);
    g.gain.setValueAtTime(gain * (big ? 1.5 : 1), t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + (big ? 0.26 : 0.13));
    n.buffer = hiss;
    f.type = "bandpass";
    f.frequency.value = big ? 260 : 620 + Math.random() * 260;
    k.gain.setValueAtTime(gain * 0.6, t);
    k.gain.exponentialRampToValueAtTime(1e-4, t + 0.09);
    o.connect(g).connect(ctx.destination);
    n.connect(f).connect(k).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.3);
    n.start(t);
  };
}

const SHOUT = ["Slow down!", "Watch the children!", "Whose horse is that?", "This is a kampung, not a battlefield!"];
export async function loadRide({ renderer, S, world, folk }) {
  const land = terrain(world), thud = hooves(), seen = new THREE.Frustum(), view = new THREE.Matrix4(), ball = new THREE.Sphere(), v = new V3(), herd = [], groups = [], see = [];
  for (const [name, kit] of Object.entries(KIT)) {
    const wrapper = new THREE.Group(), [x, z, yaw] = HOMES[name], decal = new THREE.Group(), h = { name, ...kit, x, z, yaw, wrapper, decal, steed: null, asked: false, circles: kit.spec.shape.map(([, r]) => ({ x, z, r: max(0.3, r), y0: -1000, y1: -1000, person: true })) };
    wrapper.visible = decal.visible = false;
    groups.push(wrapper, decal);
    world.circles.push(...h.circles);
    h.preview = () => {
      if (!h.asked) fetchOne(h).catch(() => h.asked = false);
      return h.steed;
    };
    herd.push(h);
  }
  const fetchOne = async (h) => {
    h.asked = true;
    const s = await loadSteed(h.name, h.spec.big);
    Object.assign(walker(s, h.spec, (x, z, y) => {
      const f = land.floor(x, z, y);
      return Number.isFinite(f) ? f : y;
    }), { x: h.x, z: h.z, yaw: h.yaw, y: land.floor(h.x, h.z, 20), circles: h.circles });
    s.plant();
    h.live = h.body(s);
    h.shade = shadow(s, land.floor, h.spec.big > 1 ? 10 : 6.5);
    h.inner = new THREE.Group().add(s.group);
    h.wrapper.add(h.inner);
    h.decal.add(h.shade.mesh);
    if (h.name === "horse") {
      h.reins = reins(s);
      h.inner.add(h.reins.mesh);
    }
    S.hideInDeck.push(h.inner);
    S.hideInWater.push(h.inner);
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), was = renderer.getRenderTarget(), eye = new THREE.PerspectiveCamera(), both = new THREE.Group().add(h.inner, h.shade.mesh);
    renderer.setRenderTarget(target);
    const ready = renderer.compileAsync(both, eye, S.scene);
    renderer.setRenderTarget(was);
    h.wrapper.add(h.inner);
    h.decal.add(h.shade.mesh);
    await ready;
    target.dispose();
    h.steed = s;
    mark(h);
  };
  const mark = (h, off) => {
    const s = h.steed;
    h.spec.shape.forEach(([d], i) => Object.assign(h.circles[i], { x: s.x + sin(s.yaw) * d, z: s.z + cos(s.yaw) * d, y0: off ? -1000 : s.y - 0.2, y1: off ? -1000 : s.y + h.spec.tall * 0.72 }));
  };
  const animate = (h, dt, held) => {
    const s = h.steed;
    s.move(dt);
    s.place(dt);
    h.live(dt, held);
    s.feet();
    s.group.updateMatrixWorld(true);
  };

  let pose = null, sat = null, moved = false, spot = null, wait = 0, leaving = false, boom = 3, high = 1.5, side = 0.5, was = null;
  const seat = new V3(), turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), e = new THREE.Euler(), feet = [new V3(), new V3()], hands = [new V3(), new V3()], thumbs = [new V3(), new V3()], put = (b, x, y, z, out) => b.localToWorld(out.set(x, y, z).sub(b.rest));
  let bounce = 0, bouncing = 0, last = 0, lean = 0;
  const saddle = (h, hero, dt) => {
    const s = h.steed, m = s.marks, b = s.bone, back = b.spine, big = h.name === "elephant", g = s.gallop, p = s.phase * 2 * PI;
    put(back, ...m.seat, seat);
    back.getWorldQuaternion(turn);
    e.setFromQuaternion(turn, "YXZ");
    turn.setFromEuler(e.set(e.x * 0.4, e.y, e.z * 0.55, "YXZ"));
    if (dt > 0) {
      bouncing += ((last - seat.y) * 60 - bounce * 170 - bouncing * 13) * dt;
      bounce = max(-0.03, min(0.055, bounce + bouncing * dt));
      last += (seat.y - last) * min(1, dt * 14);
      lean += ((big ? 1 + 3 * g : 3 + 17 * g + 2 * s.pace) - lean) * min(1, dt * 4);
    }
    const post = big ? 0 : max(0, s.lift ? 0.05 : 0) + g * (0.055 + 0.022 * cos(p - 5.2)), air = max(0, bounce) * (big ? 0.4 : 1);
    [1, -1].forEach((k, i) => {
      put(back, m.foot[0] * k, m.foot[1] + 0.085, m.foot[2] - (big ? 0.05 : 0.12), feet[i]);
      if (big) {
        put(back, m.grip[0] * k, m.grip[1] - 0.035, m.grip[2], hands[i]);
        thumbs[i].set(k * 0.1, 1, 0).applyQuaternion(turn);
      } else {
        put(back, 0.075 * k, m.seat[1] + 0.27 + 0.02 * g, 0.36 + 0.09 * g + 0.035 * s.pace * cos(p * (g > 0.5 ? 1 : 2) + 1.2), hands[i]);
        thumbs[i].set(k * -0.35, 1, 0.25).applyQuaternion(turn);
      }
    });
    pose.sit(dt, { seat, turn, high: (big ? 0.095 : 0.085) + post + air, lean: lean + (big ? 0 : g * 3 * cos(p - 3.6)) + s.pace * (1 - g) * 1.6 * cos(p * 2), twist: max(-9, min(9, s.spin * 6)) + s.pace * (1 - g) * 2 * sin(p), look: max(-26, min(26, s.spin * 20)), feet, hands, thumbs, knee: big ? [0.28, 0.75, 0.7] : [0.85, 0.35, 0.9], elbow: big ? [0.8, -0.6, -0.5] : [0.45, -0.7, -0.75], toe: big ? 6 : -9 });
    h.reins?.update(hands);
  };

  const local = (s, x, z, out) => out.set(s.x + cos(s.yaw) * x + sin(s.yaw) * z, 0, s.z - sin(s.yaw) * x + cos(s.yaw) * z);
  const board = (hero, h) => {
    const s = h.steed;
    pose ??= rider(hero.hero);
    if (hero.mode || hero.action) return;
    const a = hero.here(), dx = a.x - s.x, dz = a.z - s.z, u = dx * cos(s.yaw) - dz * sin(s.yaw), w = dx * sin(s.yaw) + dz * cos(s.yaw);
    const flank = (k) => {
      const at = local(s, k * h.side, s.marks.seat[2], new V3());
      at.y = hero.floor(at.x, at.z, s.y + 0.3);
      return at;
    };
    const k = u < 0 ? -1 : 1, at = flank(k), legs = [new V3(a.x, a.y, a.z)], end = h.spec.shape[w > 0 ? 0 : h.spec.shape.length - 1][0];
    if (abs(u) < h.side * 0.8 && abs(w) > abs(end) * 0.7) legs.push(local(s, k * h.side * 1.15, end * 1.05, new V3()));
    legs.push(at);
    const len = legs.slice(1).map((p, i) => max(0.01, hypot(p.x - legs[i].x, p.z - legs[i].z))), far = len.reduce((x, y) => x + y, 0), stroll = far / 2.6, from = { x: at.x, y: at.y, z: at.z, facing: s.yaw - k * PI / 2 };
    let t = 0, before = 0;
    hero.input = null;
    mark(h, true);
    hero.mode = {
      name: "ride",
      step(hero, input, dt) {
        t += dt;
        s.speed = s.spin = 0;
        h.dip = h.name === "elephant" ? ss(0, 0.6, t) * (1 - ss(stroll + h.rise * 0.75, stroll + h.rise + 0.5, t)) : 0;
        s.dip = h.dip * 0.42;
        if (t < stroll) {
          let d = t / stroll * far, i = 0;
          while (i < len.length - 1 && d > len[i]) d -= len[i++];
          const p = legs[i], q = legs[i + 1], g = min(1, d / len[i]), go = t / stroll * far - before;
          before += go;
          hero.x = mix(p.x, q.x, g);
          hero.z = mix(p.z, q.z, g);
          const f = hero.floor(hero.x, hero.z);
          if (abs(f - hero.feet) < 0.5) hero.feet = f;
          hero.heading = atan2(q.x - p.x, q.z - p.z);
          return go;
        }
        hero.x = from.x;
        hero.z = from.z;
        hero.feet = from.y;
        hero.heading = from.facing;
        if (t > stroll + h.rise) {
          sat = h;
          leaving = moved = false;
          wait = 0;
          spot = null;
          hero.mode = riding;
          if (h.name !== "horse" || !world.leave?.()) world.blame?.(h.blame);
        }
        return 0;
      },
      pose(hero, dt) {
        animate(h, dt, true);
        h.reins?.update();
        const p = min(1, max(0, (t - stroll) / h.rise));
        climb(h, hero, dt, from, p, false);
      }
    };
  };
  const climb = (h, hero, dt, from, p, down) => {
    const s = h.steed, g = hero.hero.group, big = h.name === "elephant";
    pose.release();
    if (!p && !down) return hero.hero.move(2.4, dt);
    put(s.bone.spine, ...s.marks.seat, seat);
    const lip = seat.y - (big ? 0.35 : 0.12), ux = sin(from.facing), uz = cos(from.facing);
    const q = down ? ss(0, 1, p) ** 1.5 : ss(0.08, 0.85, p), out = down ? min(1, p * 2.2) : 1 - ss(0.55, 1, p), y = mix(from.y, seat.y - (down ? 0.5 : 0.75), down ? 1 - q : q);
    g.position.set(mix(seat.x, from.x, out), y, mix(seat.z, from.z, out));
    g.quaternion.setFromAxisAngle(v.set(0, 1, 0), from.facing);
    hero.hero.act(down ? "fall" : big ? "pull" : "climb", down ? 0.25 + p * 0.7 : min(0.98, p), { x: from.x + ux * (h.side * 0.5), y: lip, z: from.z + uz * (h.side * 0.5) });
    pose.hold();
    saddle(h, hero, dt);
    pose.blend(down ? 1 - ss(0, 0.45, p) : ss(0.5, 1, p));
    hero.turned = hero.heading;
    if (down || p < 0.8) h.reins?.update();
  };

  const seek = (hero, h) => {
    const s = h.steed;
    mark(h);
    let found = null;
    const rim = h.spec.shape.map(([d, r]) => [d, r]), order = [];
    for (const k of [1, -1]) for (const dz of [0, -0.4, 0.4, -0.9, 0.9, 1.4]) for (const more of [0, 0.35]) order.push([k * (h.side + more), s.marks.seat[2] + dz]);
    for (let i = 0; i < 16; i++) for (const more of [0.45, 0.9]) order.push([sin(i * PI / 8) * (rim[1][1] + more), cos(i * PI / 8) * (rim[0][0] + rim[0][1] + more - 0.2)]);
    for (const [x, z] of order) {
      const p = local(s, x, z, new V3()), y = hero.floor(p.x, p.z, s.y + 0.6);
      if (!(y > WATER - 0.1) || abs(y - s.y) > 1 || !hero.footing(p.x, p.z, y) || hero.hits(p.x, p.z, y)) continue;
      p.y = y;
      found = p;
      break;
    }
    mark(h, true);
    return found;
  };
  const alight = (hero, h, at) => {
    const s = h.steed, ux = at.x - s.x, uz = at.z - s.z, from = { x: at.x, y: at.y, z: at.z, facing: atan2(ux, uz) }, time = h.name === "elephant" ? 1.25 : 0.75;
    let t = 0;
    hero.mode = {
      name: "ride",
      step(hero, input, dt) {
        t += dt;
        s.speed = s.spin = 0;
        s.dip = h.name === "elephant" ? 0.42 * ss(0, 0.4, t) * (1 - ss(0.95, 1.25, t)) : 0;
        const p = min(1, t / time);
        Object.assign(hero, { x: mix(s.x, at.x, ss(0, 0.5, p)), z: mix(s.z, at.z, ss(0, 0.5, p)), feet: at.y, heading: from.facing });
        if (p === 1) {
          Object.assign(hero, { x: at.x, z: at.z, feet: at.y, turned: from.facing, mode: null });
          pose.release();
          s.dip = 0;
          sat = null;
          mark(h);
          thud(0.5, false, 0);
        }
        return 0;
      },
      pose(hero, dt) {
        animate(h, dt, true);
        climb(h, hero, dt, from, min(1, t / time), true);
      }
    };
  };

  const drive = (h, dt, { want, aim, top, back = false, hard = false, hop = false }) => {
    const s = h.steed, spec = h.spec, off = wrap(aim - s.yaw), old = { x: s.x, z: s.z, yaw: s.yaw, y: s.y };
    const rate = top > s.speed ? spec.quick * (1 + 0.4 * (s.speed > 2)) : hard ? 7 : 4.2 * (spec.big > 1 ? 0.55 : 1);
    s.speed += max(-rate * dt * 1.6, min(rate * dt * 1.6, top - s.speed));
    const most = spec.turn * (1 - 0.42 * s.gallop), spin = back ? 0 : max(-most, min(most, off * 3.2)) * want;
    s.spin += (spin - s.spin) * min(1, dt * (spec.big > 1 ? 3 : 7));
    if (hop && spec.hop && !s.lift) s.fall = spec.hop, s.lift = 0.001, thud(0.6, false, 0);
    if (s.lift) {
      s.fall -= 11.5 * dt;
      s.lift += s.fall * dt;
      if (s.lift <= 0) s.lift = 0;
    }
    const near = land.around(s, spec), n = max(1, Math.ceil(abs(s.speed) * dt / 0.12)), d = dt / n;
    for (let i = 0; i < n; i++) {
      const was = { x: s.x, z: s.z, yaw: s.yaw, y: s.y }, mx = sin(s.yaw) * s.speed * d, mz = cos(s.yaw) * s.speed * d, yaw = s.yaw + s.spin * d;
      if (![[1, 1], [1, 0], [0, 1]].some(([go, r]) => {
        Object.assign(s, { x: was.x + mx * go, z: was.z + mz * go, yaw: r ? yaw : was.yaw });
        return land.free(s, spec, was, near);
      })) {
        Object.assign(s, was);
        break;
      }
      const y = land.floor(s.x, s.z, s.y);
      if (Number.isFinite(y)) s.y = y;
    }
    const real = ((s.x - old.x) * sin(old.yaw) + (s.z - old.z) * cos(old.yaw)) / dt;
    if (real * s.speed <= 0) s.speed = want && real === 0 ? s.speed * 0.5 : 0;
    else if (abs(real) < abs(s.speed)) s.speed = real;
    s.spin = max(-3, min(3, wrap(s.yaw - old.yaw) / dt));
    s.stuck = want && abs(real) < 0.15 && abs(s.spin) < 0.15 ? (s.stuck ?? 0) + dt : max(0, (s.stuck ?? 0) - dt * (back ? 0.12 : 1));
  };

  let auto = null, lens = null;
  const halt = (hero, line) => {
    auto = null;
    if (line) hero.tell?.(line, 2.6);
  };
  const guide = (hero, s, spec, dt) => {
    const { to } = auto, left = hypot(to[0] - s.x, to[1] - s.z);
    if (left < 5) return halt(hero, "We’re there."), null;
    auto.t += dt;
    if (left < auto.best - 2) auto.best = left, auto.idle = 0;
    else if ((auto.idle += dt) > 45 || auto.fails > 9) return halt(hero, "The horse won’t go any further this way."), null;
    const next = trot(auto.way, [s.x, s.z], 12);
    if ((auto.look -= dt) < 0 || s.stuck > 0.7 && auto.look < 1.4) {
      auto.look = 2.2;
      if (s.stuck > 0.7) auto.fails++, auto.dodge = 1.1, auto.side = -(auto.side ?? 1), s.stuck = 0;
      const d = hypot(next[0] - s.x, next[1] - s.z), k = min(1, 32 / d), x = s.x + (next[0] - s.x) * k, z = s.z + (next[1] - s.z) * k, y = land.floor(x, z, 60), found = Number.isFinite(y) && lens ? approach({ world, land, spec, hero: { x, z, feet: y }, cam: lens, steed: s }) : null;
      auto.path = found && !found.fresh ? found.path : null;
      if (auto.path) s.stuck = 0, auto.fails = max(0, auto.fails - 0.5);
    }
    const p = auto.path;
    while (p?.length > 1 && hypot(p[0][0] - s.x, p[0][1] - s.z) < 1.6 + s.speed * 0.3) p.shift();
    if (p?.length === 1 && hypot(p[0][0] - s.x, p[0][1] - s.z) < 6) auto.look = min(auto.look, 0);
    const [x, z] = p?.[0] ?? next, off = abs(wrap(atan2(x - s.x, z - s.z) - s.yaw));
    if ((auto.dodge -= dt) > 0) {
      const back = auto.dodge > 0.75, along = atan2(next[0] - s.x, next[1] - s.z);
      return { aim: back ? s.yaw : along + auto.side * 0.75, top: back ? -1.2 : 1.6, back };
    }
    return { aim: atan2(x - s.x, z - s.z), top: min(spec.run * 0.78, 2 + left * 0.4) * max(0.18, 1 - max(0, off - 0.3) * 0.9) };
  };
  const goTo = (hero, to) => {
    if (!sat || hero.mode !== riding || !to) return auto = null, false;
    const s = sat.steed;
    auto = { to, way: route([s.x, s.z], to), best: 1e9, idle: 0, look: 0, t: 0, fails: 0, path: null, dodge: 0 };
    return true;
  };
  const riding = {
    name: "ride",
    step(hero, input, dt) {
      const h = sat, s = h.steed, spec = h.spec, touch = hero.stickX || hero.stickZ, pushd = min(1, hypot(input.x, input.z)), want = leaving || pushd < 0.12 ? 0 : 1, run = input.run && !(touch && pushd < 0.8);
      const aim = want ? atan2(input.dx, input.dz) : s.yaw, off = wrap(aim - s.yaw);
      const back = want && abs(off) > 2.2 && s.stuck > 0.25, top = want ? (run ? spec.run : spec.walk * max(0.5, pushd)) * (back ? -0.45 : max(0.16, 1 - max(0, abs(off) - 0.5) * 0.75)) : 0;
      if (want) moved = true;
      if (want || leaving || input.up) auto = null;
      const led = auto && dt > 0 ? guide(hero, s, spec, dt) : null;
      if (led) drive(h, dt, { want: 1, aim: led.aim, top: led.top, back: led.back });
      else if (dt > 0) {
        drive(h, dt, { want, aim, top, back, hard: leaving, hop: (input.up || input.down) && !leaving });
      }
      Object.assign(hero, { x: s.x, z: s.z, feet: s.y, heading: s.yaw, turned: s.yaw, trot: s.speed });
      if (leaving && abs(s.speed) < 0.5 && !s.lift) {
        spot = seek(hero, h);
        if (spot) alight(hero, h, spot);
        leaving = false;
      }
      return 0;
    },
    pose(hero, dt) {
      animate(sat, dt, true);
      saddle(sat, hero, dt);
    }
  };

  const solid = (hero) => (was ??= stout(hero))();
  const prev = new THREE.Matrix4(), now = new THREE.Matrix4(), spot2 = new V3();
  let fov = 0, haste = 0, shakeN = 0, shouts = 0;
  const scared = new Map();
  const rush = (cam, dt) => {
    now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    const s = sat?.steed, k = haste * min(1.6, 0.02 / max(0.004, dt));
    if (S.post && s && haste > 0.02 && dt > 0) {
      const a = spot2.set(s.x, s.y + 1.35, s.z).project(cam), d = hypot(s.x - cam.position.x, s.z - cam.position.z), size = 1 / (d * Math.tan(cam.fov * PI / 360));
      S.post.rush = { k: k * 1.5, prev: prev.clone(), keep: [a.x / 2 + 0.5, a.y / 2 + 0.5, size * 0.62 / cam.aspect + 0.02, size * 0.82], near: d + 1.7 };
    } else if (S.post) S.post.rush = null;
    prev.copy(now);
  };
  const widen = (cam, dt, to) => {
    if (!fov) fov = cam.fov;
    const was = cam.fov, goal = fov + to;
    if (abs(was - goal) < 0.02 && !to) {
      if (was !== fov) cam.fov = fov, cam.updateProjectionMatrix();
      return;
    }
    cam.fov = was + (goal - was) * min(1, dt * 2.6);
    cam.updateProjectionMatrix();
  };
  const film = (hero, cam, dt) => {
    const h = sat, s = h.steed, q = solid(hero), k = min(1, dt * 7), rx = cos(hero.yaw), rz = -sin(hero.yaw), pitch = hero.pitch - (h.name === "elephant" ? 0.09 : 0.05), cx = -sin(hero.yaw) * cos(pitch), cy = sin(pitch), cz = -cos(hero.yaw) * cos(pitch);
    const fast = h.name === "horse" ? ss(4.6, 9.2, abs(s.speed)) : 0;
    haste += (fast - haste) * min(1, dt * 3);
    shakeN += dt * (9 + 7 * haste);
    high += (s.base + h.eye - 0.42 * haste + s.lift * 0.5 - high) * k;
    side += ((h.name === "elephant" ? 0.9 : 0.55) - side) * k;
    const at = (d) => [s.x + rx * side - cx * d, high - cy * d, s.z + rz * side - cz * d];
    const open = ([x, y, z]) => {
      const f = land.floor(x, z, s.y + 1);
      return y > max(WATER + 0.3, Number.isFinite(f) ? f + 0.3 : -9) && !q.hits(x, z, y - 0.15, 0.15, 0.3);
    };
    let room = 1.6;
    const most = h.boom + 0.45 * s.gallop + 0.25 * haste;
    while (room < most && open(at(room + 0.15))) room += 0.15;
    boom = min(room, boom + (room - boom) * min(1, dt * 3));
    cam.position.set(...at(boom));
    const bob = taste.shake ? haste : 0;
    cam.position.y += bob * (0.016 * sin(shakeN * 1.9) + 0.01 * sin(shakeN * 3.3));
    cam.lookAt(...at(-6));
    if (haste > 0.02) cam.rotateZ(0.022 * -s.spin * haste + 0.0035 * sin(shakeN) * bob);
    widen(cam, dt, 17 * haste);
    cam.updateMatrixWorld();
    hero.me.body.visible = true;
  };

  let told = 0;
  const call = (hero, cam) => {
    const h = herd[0], s = h.steed;
    if (sat || hero.mode?.name === "ride" || hero.mode?.name === "caught") return;
    hero.heard?.push("whistle");
    h.wanted = !s;
    if (!s) return h.asked || fetchOne(h).catch(() => h.asked = false);
    const way = approach({ world, land, spec: h.spec, hero, cam, steed: s });
    if (!way) return hero.tell?.(["The horse can’t get to me here.", "Too tight for a horse. I should find open ground."][told++ % 2], 3);
    const [x, z] = way.path[0];
    if (way.fresh) Object.assign(s, { x: way.x, z: way.z, y: way.y, yaw: atan2(x - way.x, z - way.z), speed: 6, spin: 0, lift: 0 }), s.plant?.();
    h.come = { path: way.path, t: 0, again: 2, to: [hero.x, hero.z] };
  };
  const come = (h, hero, cam, dt) => {
    const s = h.steed, c = h.come;
    c.t += dt;
    if ((c.again -= dt) < 0) {
      c.again = 1.2;
      if (hypot(hero.x - c.to[0], hero.z - c.to[1]) > 2.5 || s.stuck > 0.8) {
        const way = approach({ world, land, spec: h.spec, hero, cam, steed: s });
        if (way && !way.fresh) c.path = way.path, c.to = [hero.x, hero.z];
      }
    }
    while (c.path.length > 1 && hypot(c.path[0][0] - s.x, c.path[0][1] - s.z) < 1.1 + abs(s.speed) * 0.24) c.path.shift();
    let left = hypot(c.path[0][0] - s.x, c.path[0][1] - s.z);
    const aim = left > 0.4 ? atan2(c.path[0][0] - s.x, c.path[0][1] - s.z) : s.yaw, off = abs(wrap(aim - s.yaw));
    c.path.forEach((p, i, a) => i && (left += hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1])));
    const slow = left < 0.35 || c.t > 30 || s.stuck > 2.5;
    drive(h, dt, { want: slow ? 0 : 1, aim, top: slow ? 0 : min(h.spec.run, max(0.7, Math.sqrt(6.4 * left))) * max(0.2, 1 - max(0, off - 0.3)), hard: slow });
    animate(h, dt, false);
    h.reins?.update();
    mark(h);
    if (slow && abs(s.speed) < 0.3) h.come = null;
  };

  const offer = (hero) => {
    if (sat && hero.mode === riding) {
      const s = sat.steed;
      if (abs(s.speed) > 1.2 || s.lift || leaving) return;
      if (--wait < 0) {
        wait = 8;
        spot = seek(hero, sat);
      }
      const how = moved ? "" : `<span class="talkKey"><br>${say(sat.name === "horse" ? "W A S D ride · Shift gallop · Space hop" : "W A S D ride · Shift faster")}</span>`;
      if (spot) hero.offer = { text: say("Get down") + how, label: "Get down", first: true, go: () => leaving = true };
      return;
    }
    if (hero.mode || hero.action || hero.offer?.first) return;
    let best = null, near = 1e9;
    for (const h of herd) {
      if (!h.steed || h.come && abs(h.steed.speed) > 2 || abs(hero.feet - h.steed.y) > 0.9) continue;
      const s = h.steed, d = min(...h.spec.shape.map(([k, r]) => hypot(hero.x - s.x - sin(s.yaw) * k, hero.z - s.z - cos(s.yaw) * k) - r));
      if (d < 1.3 && d < near) best = h, near = d;
    }
    if (best) hero.offer = { text: say(best.ask), label: "Ride", go: () => board(hero, best) };
  };

  const update = (hero, cam, dt) => {
    lens = cam;
    if (!sat) auto = null;
    mist.value = 1 - 0.85 * min(1, max(0, (-60 - hero.z) / 16));
    if (sat && hero.mode?.name !== "ride") {
      pose.release();
      mark(sat);
      sat.steed.lift = sat.steed.dip = 0;
      sat = null;
      leaving = false;
    }
    const on = sat && hero.mode?.name === "ride";
    if (on) film(hero, cam, dt);
    else if (hero.mode?.name !== "ride") {
      haste = 0;
      widen(cam, dt, hero.sprinting && !hero.mode ? 5 : 0);
      boom = hypot(cam.position.x - hero.x, cam.position.z - hero.z);
      high = cam.position.y;
      side = 0.52;
    }
    rush(cam, dt);
    if (on && dt > 0 && abs(sat.steed.speed) > 4.5) {
      const s = sat.steed, fx = sin(s.yaw), fz = cos(s.yaw);
      for (const p of folk?.list ?? []) {
        const dx = p.x - s.x, dz = p.z - s.z, on = dx * fx + dz * fz, off = abs(dx * fz - dz * fx);
        if (on < -1 || on > 5.5 || off > 1.9 || abs((p.y ?? 0) - s.y) > 1.2 || (scared.get(p) ?? 0) > G.uTime.value) continue;
        scared.set(p, G.uTime.value + 14);
        folk.startle?.(p, s.x, s.z);
        if (p.name && shouts++ % 2 === 0) folk.hail(p.name, say(SHOUT[(shouts >> 1) % SHOUT.length]), 2.2, p);
      }
    }
    hero.rush = haste;
    view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    seen.setFromProjectionMatrix(view);
    for (const h of herd) {
      const s = h.steed, d = hypot((s ?? h).x - cam.position.x, (s ?? h).z - cam.position.z);
      if (!h.asked && d < FETCH && cam.position.z < -8) fetchOne(h).catch(() => setTimeout(() => h.asked = false, 8e3));
      if (!s) continue;
      const mine = hero.mode?.name === "ride" && (sat === h || !s.circles.some((c) => c.y0 > -900));
      ball.center.set(s.x, s.y + h.spec.tall * 0.45, s.z);
      ball.radius = h.spec.big > 1 ? 3.2 : 1.9;
      h.wrapper.visible = h.decal.visible = mine || d < NEAR * air.reach && seen.intersectsSphere(ball);
      if (h.wanted) h.wanted = false, call(hero, cam);
      if (h.come && (mine || dt <= 0)) h.come = mine ? null : h.come;
      else if (h.come) come(h, hero, cam, dt);
      else if (h.wrapper.visible && !mine) {
        s.speed = s.spin = 0;
        animate(h, dt, false);
        h.reins?.update();
      }
      if (h.wrapper.visible) h.shade.update();
      for (const f of s.landed.splice(0)) {
        if (d < 30) thud(f, h.spec.big > 1, d);
        const back = sin(s.phase * 40) * 0.6 - 0.3, x = s.x + sin(s.yaw) * back + cos(s.yaw) * 0.18 * sign(sin(s.phase * 77)), z = s.z + cos(s.yaw) * back - sin(s.yaw) * 0.18 * sign(sin(s.phase * 77)), v = abs(s.speed);
        if (v < 2.4 || d > 34) continue;
        const wet = s.y < WATER + 0.12;
        S.dust?.puff(x, wet ? WATER : s.y, z, wet ? 9 : 1 + Math.round(v * 0.32 * h.spec.big), { vx: -sin(s.yaw) * v * 0.16, vz: -cos(s.yaw) * v * 0.16, size: (0.13 + v * 0.017) * h.spec.big, wet: +wet, up: wet ? 2.4 : 0.55 + v * 0.05 });
      }
      s.landed.length = 0;
    }
    if (hero.mode?.name === "ride") {
      const p = hero.hero.group.position;
      G.uHeroA.value.set(p.x, p.y + 0.95, p.z, 0.17);
      G.uHeroB.value.set(p.x, p.y + 1.5, p.z, 1);
    }
    world.riding = on ? sat.name : null;
    offer(hero);
  };
  return { groups, see: groups.slice().filter((_, i) => i % 2), update, herd, land, whistle: call, goTo, get led() {
    return !!auto;
  } };
}
