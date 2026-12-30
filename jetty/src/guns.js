import * as THREE from "three";
import { bearing, FALL, SHOT, tilt, toLocal, toWorld, WATER } from "./float.js";
import { heading } from "./sail.js";
import { patch } from "./shading.js";
import { ss, wrap } from "./sums.js";
const { abs, cos, hypot, max, min, PI, random, sign, sin } = Math, V3 = THREE.Vector3, SHOTS = 40, DOTS = 48;
export const REACH = 165, ARC = 0.62, LOAD = 5;

export const arrive = (from, to, by, vx, vz) => {
  let x = to.x, z = to.z;
  for (let i = 0; i < 2; i++) {
    const t = hypot(x - from.x, z - from.z) / by;
    x = to.x + vx * t;
    z = to.z + vz * t;
  }
  return { x, z };
};
export function sighting(b, look, foes, clamp = true) {
  const front = abs(look) < 0.62, s = front ? 0 : sign(look) || 1, mid = s * PI / 2, a = clamp ? mid + max(-ARC, min(ARC, look - mid)) : look;
  let best = null, off = 0.34;
  for (const o of foes) {
    const way = heading(o.b.hd), p = arrive(b, o.b, SHOT, sin(way) * o.b.speed, cos(way) * o.b.speed), d = hypot(p.x - b.x, p.z - b.z), to = bearing(b, p.x, p.z), e = abs(wrap(to - look));
    if (d > REACH || abs(wrap(to - mid)) > ARC + 0.12 || e > off) continue;
    off = e;
    best = { o, a: to, range: d };
  }
  return { s, a: best?.a ?? a, range: best?.range ?? null, foe: best?.o ?? null };
}

export function gunnery({ S, group, hear }) {
  const geo = new THREE.SphereGeometry(0.17, 8, 6), iron = patch(new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.6 }), "plain", { shade: 1 }), mesh = new THREE.InstancedMesh(geo, iron, SHOTS), m4 = new THREE.Matrix4(), live = [], late = [], me = { x: 0, z: 0 }, at = new V3();
  Object.assign(mesh, { count: 0, visible: false, frustumCulled: false });
  const spots = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3).setUsage(THREE.DynamicDrawUsage), A = new THREE.BufferAttribute(new Float32Array(DOTS), 1).setUsage(THREE.DynamicDrawUsage), tone = { value: new THREE.Color(1, 0.8, 0.45) }, big = { value: 5 };
  spots.setAttribute("position", P);
  spots.setAttribute("a", A);
  const dots = new THREE.Points(spots, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tone, big }, vertexShader: "attribute float a; uniform float big; varying float vA; void main(){ vA=a; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=big*(.8+16./max(12.,-p.z)); }", fragmentShader: "uniform vec3 tone; varying float vA; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(tone,vA*smoothstep(.5,.32,r)); }" }));
  Object.assign(dots, { visible: false, frustumCulled: false, renderOrder: 6 });
  group.add(mesh, dots);
  S.hideInDeck.push(dots, mesh);
  S.hideInWater.push(dots, mesh);
  S.thin?.base.push(dots);
  return {
    mesh, dots, live, me,
    blast(p, d) {
      S.dust?.puff(p.x + d.x * 0.6, p.y, p.z + d.z * 0.6, 3, { kind: "flash", size: 0.7, up: 0, wide: 0.6 });
      for (const [k, n] of [[3, 6], [7, 6], [11, 5]]) S.dust?.puff(p.x + d.x * k * 0.2, p.y, p.z + d.z * k * 0.2, n, { kind: "smoke", size: 0.95, up: 0.5, vx: d.x * k, vz: d.z * k, wide: 1.4 });
    },
    shoot(own, from, yaw, range, spread = 0, near = true) {
      const a = yaw + (random() - 0.5) * 2 * spread, r = max(12, range * (1 + (random() - 0.5) * 2 * spread * 1.6)), up = tilt(r), d = { x: sin(a) * cos(up), z: cos(a) * cos(up) };
      live.push({ own, x: from.x, y: from.y, z: from.z, vx: d.x * SHOT, vy: sin(up) * SHOT - 0.3, vz: d.z * SHOT, t: 0, whiz: false });
      if (live.length > SHOTS) live.shift();
      this.blast(from, d);
      hear(near ? "boom" : "thunder");
    },
    volley(own, list) {
      late.push(...list.map((go, i) => ({ own, go, t: i * 0.13 })));
    },
    aim(show, ready, from, yaw, range) {
      dots.visible = show;
      if (!show) return;
      tone.value.setRGB(...ready ? [1.5, 0.62, 0.06] : [0.4, 0.42, 0.45]);
      const n = max(1, from.length), each = Math.floor(DOTS / n);
      let i = 0;
      for (const p of from) {
        const up = tilt(range), v = SHOT * cos(up), long = range / v;
        for (let j = 1; j <= each && i < DOTS; j++, i++) {
          const t = long * j / each;
          P.setXYZ(i, p.x + sin(yaw) * v * t, max(WATER + 0.25, p.y + (sin(up) * SHOT - 0.3) * t - FALL / 2 * t * t), p.z + cos(yaw) * v * t);
          A.setX(i, (ready ? 0.95 : 0.4) * ss(0, 0.2, j / each) * (0.45 + 0.55 * j / each));
        }
      }
      spots.setDrawRange(0, i);
      P.needsUpdate = A.needsUpdate = true;
    },
    step(dt, ships, screen = 1) {
      big.value = 6.5 * screen;
      for (let i = late.length; i--;) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].go();
      for (let i = live.length; i--;) {
        const o = live[i], n = max(1, Math.ceil(dt * SHOT / 1.2)), h = dt / n;
        let gone = (o.t += dt) > 6;
        for (let j = 0; j < n && !gone; j++) {
          o.vy -= FALL * h;
          o.x += o.vx * h;
          o.y += o.vy * h;
          o.z += o.vz * h;
          for (const s of ships) {
            if (s === o.own || s.out || hypot(o.x - s.b.x, o.z - s.b.z) > s.f.H + 1) continue;
            const [u, v] = toLocal(s.b, o.x, o.z), y = o.y - WATER - s.b.y, ease = o.own.kind ? 0 : 1;
            if (abs(v) < s.f.H * 0.98 + ease * 0.4 && abs(u) < s.f.half(v) + 0.12 + ease * 0.7 && y > -0.4 && y < s.f.rail(v) + 0.25 + ease) {
              S.dust?.puff(o.x, o.y, o.z, 14, { kind: "chip", size: 0.7, up: 3.6, vx: -o.vx * 0.05, vz: -o.vz * 0.05, wide: 4 });
              S.dust?.puff(o.x, o.y, o.z, 4, { kind: "smoke", size: 0.6, up: 0.6, wide: 2 });
              s.struck(o, u, v);
              gone = true;
              break;
            }
          }
          if (!gone && o.y < WATER + 0.05) {
            gone = true;
            S.dust?.puff(o.x, WATER + 0.1, o.z, 12, { kind: "column", size: 0.95, up: 5.5, wide: 1.6 });
            if (hypot(o.x - me.x, o.z - me.z) < 70) hear("plunge");
          }
        }
        if (!gone && o.t > 0.1 && random() < dt * 34) S.dust?.puff(o.x, o.y, o.z, 1, { kind: "smoke", size: 0.24, up: 0.1, wide: 0.2 });
        if (gone) live.splice(i, 1);
      }
      mesh.count = live.length;
      mesh.visible = live.length > 0;
      live.forEach((o, i) => mesh.setMatrixAt(i, m4.makeTranslation(o.x, o.y, o.z)));
      mesh.instanceMatrix.needsUpdate = true;
    },
    muzzle(ship, g, out = at) {
      const { b } = ship, [x, z] = toWorld(b, g.x + sin(g.yaw) * 0.95, g.z + cos(g.yaw) * 0.95);
      return out.set(x, WATER + b.y + g.y - sin(b.pitch) * g.z + sin(b.roll) * g.x + sin(g.pitch) * 0.95, z).clone();
    }
  };
}
