import { G } from "./shading.js";
import { Motion } from "./parkour.js";
const { sin, cos, min, max, abs, PI } = Math, WALK = 2.32, RUN = 4.3;
class Player extends Motion {
  constructor(world, canvas, hero) {
    super(world);
    this.yaw = 0;
    this.pitch = -0.035;
    this.heading = this.turned = PI;
    this.stride = this.pace = 0;
    this.t = 0;
    this.boom = 3;
    this.keys = new Set();
    this.fresh = new Set();
    this.late = new Set();
    this.padA = this.padB = false;
    this.moved = false;
    this.speed = 0;
    this.hero = hero;
    this.me = { body: hero.group };
    this.listen(canvas);
    this.touch();
  }
  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = max(-1.1, min(0.62, this.pitch - dy));
  }
  touch() {
    const stick = document.getElementById("stick");
    let finger = null;
    const reset = () => {
      finger = null;
      this.stickX = this.stickZ = 0;
      stick.firstElementChild.style.transform = "";
    };
    const steer = (e) => {
      if (e.pointerId !== finger) return;
      const { left, top, width } = stick.getBoundingClientRect(), r = width / 2;
      const x = e.clientX - left - r, z = top + r - e.clientY, d = Math.hypot(x, z);
      const scale = min(1, max(0, (d / r - 0.12) / 0.68)) / (d || 1);
      this.stickX = x * scale;
      this.stickZ = z * scale;
      stick.firstElementChild.style.transform = `translate(${32 * this.stickX}px,${-32 * this.stickZ}px)`;
    };
    reset();
    stick.onpointerdown = (e) => {
      if (finger !== null) return;
      finger = e.pointerId;
      stick.setPointerCapture(finger);
      steer(e);
    };
    stick.onpointermove = steer;
    stick.onlostpointercapture = stick.onpointercancel = stick.onpointerup = (e) => {
      if (e.pointerId === finger) reset();
    };
    addEventListener("blur", reset);
    document.getElementById("up").onpointerdown = () => this.fresh.add("TouchA");
    document.getElementById("down").onpointerdown = () => this.fresh.add("KeyC");
  }
  listen(c) {
    const code = (e) => ["Space", "KeyC", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code);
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
      this.input = null;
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
    x += this.stickX;
    z += this.stickZ;
    run ||= this.stickX !== 0 || this.stickZ !== 0;
    const a = !!pad?.buttons[0]?.pressed, b = !!pad?.buttons[1]?.pressed;
    const interact = (a && !this.padA) || this.fresh.has("TouchA");
    if (interact && this.talk) this.talk();
    const up = this.fresh.has("Space") || (interact && !this.talk);
    const down = this.fresh.has("KeyC") || (b && !this.padB);
    this.padA = a;
    this.padB = b;
    this.t += dt;
    const l = max(1, Math.hypot(x, z)), v = dt * (run ? RUN : WALK) / l, dx = (cos(this.yaw) * x - sin(this.yaw) * z) * v, dz = (-sin(this.yaw) * x - cos(this.yaw) * z) * v;
    const mv = this.advance(dt, dx, dz, !!run && Math.hypot(dx, dz) > WALK * dt, down ? "down" : up ? "up" : null);
    if (dx || dz || this.action) this.moved = true;
    if (dt > 0) this.stride += (min(1.25, mv / dt / WALK) - this.stride) * min(1, dt * 14);
    this.pace += mv;
    this.speed = dt > 0 ? mv / dt : 0;
    if (dt > 0) {
      this.fresh.clear();
      for (const c of this.late) this.keys.delete(c);
      this.late.clear();
    }
  }
  pose(dt) {
    if (this.action) this.turned = this.heading;
    else this.turned += Math.atan2(sin(this.heading - this.turned), cos(this.heading - this.turned)) * min(1, dt * 10);
    const g = this.hero.group;
    g.rotation.set(0, this.turned, 0);
    g.position.set(this.x, this.feet, this.z);
    const { name, edge } = this.action ?? {};
    if (name && !(name === "land" && this.speed > 1)) this.hero.act(name, this.p, edge);
    else this.hero.move(this.speed, dt);
    G.uHeroA.value.set(this.x, this.feet + 0.16, this.z, 0.17);
    G.uHeroB.value.set(this.x, this.feet + 1.5, this.z, 1);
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
