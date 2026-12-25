import * as THREE from "three";
import { figure } from "./keris/figure.js";
import { dress } from "./keris/traveller.js";
import { patch, G } from "./shading.js";
const { sin, cos, min, max, abs, PI } = Math, R = 0.2, WALK = 2.32, RUN = 4.3;
class Player {
  constructor(scene, world, canvas) {
    this.w = world;
    this.c = world.circles.filter((c) => c.y1 > 0.18 && c.y0 < 1.72);
    this.b = world.boxes.filter((b) => b.y1 > 0.18 && b.y0 < 1.72);
    this.x = -0.12;
    this.z = 0.1;
    this.feet = 0;
    this.yaw = 0;
    this.pitch = -0.035;
    this.heading = this.turned = PI;
    this.stride = this.pace = 0;
    this.t = 0;
    this.boom = 3;
    this.keys = new Set();
    this.fresh = new Set();
    this.late = new Set();
    this.pad = false;
    this.moved = false;
    const me = this.me = figure(0, 0, 0, 0, "#2d4b57", "#8b2f22", 1, 0, 1, false);
    this.gear = dress(me);
    this.gear.blade.visible = false;
    scene.add(me.body);
    const cache = new Map();
    me.body.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (!cache.has(m)) cache.set(m, patch(new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, side: THREE.DoubleSide, roughness: 0.86, color: new THREE.Color(0.62, 0.6, 0.57) }), "hero", { shade: 0.3, hero: true }));
      o.material = cache.get(m);
      o.castShadow = false;
      o.receiveShadow = true;
    });
    this.listen(canvas);
    this.feet = this.floor(this.x, this.z);
  }
  floor(x, z) {
    let y = -Infinity;
    for (const f of this.w.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) y = max(y, f.y);
    return y;
  }
  footing(x, z) {
    for (const [a, b] of [[0, 0], [0.18, 0], [-0.18, 0], [0, 0.18], [0, -0.18]]) if (this.floor(x + a, z + b) === -Infinity) return false;
    return true;
  }
  push(x, z) {
    for (let k = 0; k < 4; k++) {
      let hit = false;
      for (const c of this.c) {
        const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), r = c.r + R;
        if (d < r - 1e-4) {
          hit = true;
          const n = d < 1e-5 ? [1, 0] : [dx / d, dz / d];
          x = c.x + n[0] * r;
          z = c.z + n[1] * r;
        }
      }
      for (const b of this.b) {
        const c = cos(b.a), s = sin(b.a), dx = x - b.x, dz = z - b.z, u = dx * c - dz * s, v = dx * s + dz * c;
        const qu = max(-b.hx, min(b.hx, u)), qv = max(-b.hz, min(b.hz, v));
        let eu = u - qu, ev = v - qv, d = Math.hypot(eu, ev);
        if (d >= R - 1e-4) continue;
        hit = true;
        if (d < 1e-5) {
          const pu = b.hx - abs(u), pv = b.hz - abs(v);
          if (pu < pv) {
            eu = Math.sign(u) || 1;
            ev = 0;
            d = -pu;
          } else {
            eu = 0;
            ev = Math.sign(v) || 1;
            d = -pv;
          }
        } else {
          eu /= d;
          ev /= d;
        }
        const m = R - d, nu = u + eu * m, nv = v + ev * m;
        x = b.x + nu * c + nv * s;
        z = b.z - nu * s + nv * c;
      }
      if (!hit) return [x, z];
    }
    return this.hits(x, z) ? null : [x, z];
  }
  hits(x, z, r = R - 4e-3) {
    for (const c of this.c) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    for (const b of this.b) {
      const c = cos(b.a), s = sin(b.a), dx = x - b.x, dz = z - b.z, u = abs(dx * c - dz * s) - b.hx, v = abs(dx * s + dz * c) - b.hz;
      if (Math.hypot(max(u, 0), max(v, 0)) < r) return true;
    }
    return false;
  }
  go(dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.08) || 1;
    let mv = 0;
    for (let i = 0; i < n; i++) for (const [a, b] of [[dx / n, dz / n], [dx / n, 0], [0, dz / n]]) {
      if (!a && !b) continue;
      const q = this.push(this.x + a, this.z + b);
      if (q && this.footing(...q) && abs(this.floor(...q) - this.feet) < 0.45) {
        mv += Math.hypot(q[0] - this.x, q[1] - this.z);
        [this.x, this.z] = q;
        break;
      }
    }
    return mv;
  }
  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = max(-1.1, min(0.62, this.pitch - dy));
  }
  listen(c) {
    const code = (e) => ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code);
    addEventListener("keydown", (e) => {
      if (code(e) && !e.ctrlKey && !e.metaKey) {
        this.keys.add(e.code);
        if (!e.repeat) this.fresh.add(e.code);
        e.preventDefault();
      }
    });
    addEventListener("keyup", (e) => {
      if (this.fresh.has(e.code)) this.late.add(e.code);
      else this.keys.delete(e.code);
    });
    addEventListener("blur", () => {
      this.keys.clear();
      this.fresh.clear();
      this.late.clear();
    });
    let drag = null;
    c.style.touchAction = "none";
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("pointerdown", (e) => {
      if (document.pointerLockElement || drag || e.button !== 0) return;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 };
    });
    c.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId || document.pointerLockElement) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.d += abs(dx) + abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      this.look(dx * 4e-3, dy * 4e-3);
    });
    c.addEventListener("pointerup", (e) => {
      if (drag?.id !== e.pointerId) return;
      if (drag.d < 4 && e.pointerType === "mouse") {
        try {
          c.requestPointerLock?.()?.catch?.(() => {
          });
        } catch {
        }
      }
      drag = null;
    });
    c.addEventListener("lostpointercapture", () => {
      drag = null;
    });
    document.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement) this.look(e.movementX * 23e-4, e.movementY * 23e-4);
    });
  }
  step(dt) {
    const k = (c) => +this.keys.has(c);
    let x = k("KeyD") - k("KeyA"), z = k("KeyW") - k("KeyS"), run = k("ShiftLeft") || k("ShiftRight");
    this.look((k("ArrowRight") - k("ArrowLeft")) * dt * 1.85, (k("ArrowDown") - k("ArrowUp")) * dt * 1.55);
    const pad = navigator.getGamepads?.()?.find?.((g) => g && g.mapping === "standard");
    if (pad) {
      const ax = (i) => Math.sign(pad.axes[i]) * max(0, abs(pad.axes[i]) - 0.165) / 0.835;
      x += ax(0);
      z -= ax(1);
      this.look(ax(2) * dt * 2.21, ax(3) * dt * 1.78);
      run = run || pad.buttons[7]?.pressed || pad.buttons[10]?.pressed;
    }
    this.t += dt;
    const l = max(1, Math.hypot(x, z)), v = dt * (run ? RUN : WALK) / l, dx = (cos(this.yaw) * x - sin(this.yaw) * z) * v, dz = (-sin(this.yaw) * x - cos(this.yaw) * z) * v, mv = dx || dz ? this.go(dx, dz) : 0;
    if (dx || dz) {
      this.heading = Math.atan2(dx, dz);
      this.moved = true;
    }
    if (dt > 0) this.stride += (min(1.25, mv / dt / WALK) - this.stride) * min(1, dt * 14);
    this.pace += mv;
    const f = this.floor(this.x, this.z);
    if (f > -Infinity) this.feet += (f - this.feet) * min(1, dt * 14);
    this.speed = dt > 0 ? mv / dt : 0;
    if (dt > 0) {
      this.fresh.clear();
      for (const c of this.late) this.keys.delete(c);
      this.late.clear();
    }
  }
  pose(dt) {
    const { body: b, hips, legs, arms, forearms, head } = this.me, w = this.stride, t = this.t, k = sin(this.pace * 3.4);
    this.gear.ends.rotation.x = 0.05 + 0.07 * sin(t * 2) + 0.23 * w;
    this.gear.ends.rotation.z = 0.06 * sin(t * 3) + 0.11 * w * k;
    this.turned += Math.atan2(sin(this.heading - this.turned), cos(this.heading - this.turned)) * min(1, dt * 10);
    b.rotation.set(0, this.turned, 0);
    b.position.set(this.x, this.feet + 0.026 * abs(sin(this.pace * 3.4)) * w, this.z);
    hips.rotation.set(0.033 + 0.12 * w + 0.018 * sin(t * 2.3), 0.13 * k * w, 0);
    head.rotation.set(0, -hips.rotation.y, 0);
    for (const f of forearms) f.rotation.set(-0.16 - 0.18 * w, 0, 0);
    legs[0].rotation.set(0.5 * k * w, 0, 0);
    legs[1].rotation.set(-0.5 * k * w, 0, 0);
    arms[0].rotation.set(-0.35 * k * w, 0, 0);
    arms[1].rotation.set(0.35 * k * w, 0, 0);
    G.uHeroA.value.set(this.x, this.feet + 0.16, this.z, 0.17);
    G.uHeroB.value.set(this.x, this.feet + 1.5, this.z, 1);
  }
  clear(x, y, z) {
    if (y < 0.2) return false;
    for (const r of this.w.roofs) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y > r.h(x) - 0.16) return false;
    const m = 0.13;
    for (const c of this.w.circles) if (y < c.y1 + m && y > c.y0 - m && Math.hypot(x - c.x, z - c.z) < c.r + m) return false;
    for (const b of this.w.boxes) {
      if (y > b.y1 + m || y < b.y0 - m) continue;
      const c = cos(b.a), s = sin(b.a), dx = x - b.x, dz = z - b.z;
      if (abs(dx * c - dz * s) < b.hx + m && abs(dx * s + dz * c) < b.hz + m) return false;
    }
    return true;
  }
  view(cam, dt) {
    const cx = -sin(this.yaw) * cos(this.pitch), cy = sin(this.pitch), cz = -cos(this.yaw) * cos(this.pitch), rx = cos(this.yaw), rz = -sin(this.yaw), y = this.feet + 1.46;
    let side = 0.52;
    while (side > 0.05 && !this.clear(this.x + rx * side, y, this.z + rz * side)) side -= 0.08;
    const px = this.x + rx * side, pz = this.z + rz * side;
    this.side = (this.side ?? side) + (side - (this.side ?? side)) * min(1, dt * 10 || 1);
    let d = 0.3;
    for (; d < 3; d += 0.1) if (!this.clear(px - cx * d, y - cy * d, pz - cz * d)) break;
    d = max(0.35, d - 0.1);
    this.boom += (d - this.boom) * min(1, (d < this.boom ? 20 : 3.5) * dt || 1);
    const q = this.boom, sx = this.x + rx * this.side, sz = this.z + rz * this.side;
    cam.position.set(sx - cx * q, max(y - cy * q, this.feet + 0.25), sz - cz * q);
    cam.lookAt(sx + cx * 6, y + cy * 6, sz + cz * 6);
    this.me.body.visible = q > 0.8;
  }
}
export {
  Player
};
