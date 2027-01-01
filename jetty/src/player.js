import { G } from "./shading.js";
import { primaryActions } from "./actions.js";
import { remap } from "./keys.js";
import { Motion } from "./parkour.js";
import { taste } from "./taste.js";
import { touch } from "./touch.js";
import { teach } from "./words.js";
const { sin, cos, min, max, abs, PI } = Math, WALK = 2.32, RUN = 4.3, SPRINT = 6.5, LASTS = 6, BACK = 9;
remap();
class Player extends Motion {
  constructor(world, canvas, hero) {
    super(world);
    this.yaw = 0;
    this.pitch = -0.035;
    this.heading = this.turned = PI;
    this.stride = this.pace = 0;
    this.t = 0;
    this.keys = new Set();
    this.fresh = new Set();
    this.late = new Set();
    this.pads = [];
    this.padded = false;
    this.tried = { look: 0, go: 0, sprint: 0, up: 0, act: 0, map: 0, whistle: 0, down: 0, sail: 0, steer: 0, wind: 0 };
    this.offer = null;
    this.acts = [];
    this.energy = 1;
    this.spent = this.dash = this.latched = this.sprinting = this.fast = this.stroll = false;
    this.winded = 0;
    this.moved = false;
    this.looked = 9;
    this.trot = 0;
    this.speed = 0;
    this.mode = null;
    this.parts = [];
    this.canvas = canvas;
    this.hero = hero;
    this.me = { body: hero.group };
    this.ui = touch(this, canvas);
    this.listen(canvas);
  }
  look(dx, dy) {
    if (dx || dy) this.looked = 0;
    dx *= taste.swift / 100;
    dy *= taste.swift / 100 * (taste.flip ? -1 : 1);
    this.tried.look += abs(dx) + abs(dy);
    this.yaw -= dx;
    this.pitch = max(-1.1, min(0.62, this.pitch - dy));
  }
  press(code) {
    if (this.ui.stay.press(code)) return;
    this.keys.add(code);
    this.fresh.add(code);
  }
  release(code, now) {
    if (this.ui.stay.release(code)) return;
    if (!now && this.fresh.has(code)) this.late.add(code);
    else this.keys.delete(code);
  }
  drop() {
    this.input = null;
    this.stickX = this.stickZ = 0;
    this.dash = this.latched = this.grip = false;
    this.keys.clear();
    this.fresh.clear();
    this.late.clear();
  }
  listen(c) {
    const code = (e) => ["Space", "KeyC", "KeyE", "KeyL", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code);
    addEventListener("keydown", (e) => {
      if (e.code === "CapsLock" && !e.repeat) this.stroll = !this.stroll;
      this.padded = false;
      if (code(e) && !e.ctrlKey && !e.metaKey) {
        if (!e.repeat) this.press(e.code);
        e.preventDefault();
      }
    });
    addEventListener("keyup", (e) => this.release(e.code));
    addEventListener("blur", () => this.drop());
    let drag = null;
    c.style.touchAction = "none";
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("pointerdown", (e) => {
      if (document.pointerLockElement || drag || e.button !== 0 || this.ui.steers(e)) return;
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
    let x = k("KeyD") - k("KeyA"), z = k("KeyW") - k("KeyS"), dash = k("ShiftLeft") || k("ShiftRight");
    const typed = x || z;
    this.look((k("ArrowRight") - k("ArrowLeft")) * dt * 1.85, (k("ArrowDown") - k("ArrowUp")) * dt * 1.55);
    const pad = navigator.getGamepads?.()?.find?.((g) => g && g.mapping === "standard"), held = this.ui.stay.pads(pad?.buttons.map((b) => b.pressed) ?? []), hit = (i) => held[i] && !this.pads[i];
    if (pad) {
      const ax = (i) => Math.sign(pad.axes[i]) * max(0, abs(pad.axes[i]) - 0.165) / 0.835;
      x += ax(0);
      z -= ax(1);
      const flick = Math.sign(pad.axes[2]) * (abs(pad.axes[2]) > 0.7);
      if (!this.locked) this.look(ax(2) * dt * 2.21, ax(3) * dt * 1.78);
      else if (flick && flick !== this.flicked) this.lock(flick);
      this.flicked = flick;
      if (hit(11)) this.lock?.();
      dash ||= held[7];
      if (hit(10)) this.latched = !this.latched;
      if (ax(0) || ax(1) || held.some(Boolean)) this.padded = true;
    }
    teach.pad = this.padded;
    x += this.stickX;
    z += this.stickZ;
    const push = min(1, Math.hypot(x, z)), going = push > 0.02, up = this.fresh.has("Space") || hit(0), down = this.fresh.has("KeyC") || hit(1);
    if (!going) this.latched = false;
    if (going) this.tried.go += dt;
    if (up) this.tried.up++;
    if (down) this.tried.down++;
    if ((this.fresh.has("KeyE") || hit(2)) && this.offer) this.tried.act++, this.offer.go();
    this.gripped = this.keys.has("KeyE") || !!held[2] || !!this.grip;
    const plain = this.acts?.filter((a) => !a.pad) ?? [];
    [3, 5, 4, 12].forEach((b, i) => hit(b) && plain[i]?.go());
    if (!this.mode && !this.action && !this.away && (hit(3) && !plain[0] || hit(5) && !plain[1])) this.strike?.();
    if (hit(8)) this.chart?.();
    if (hit(9)) this.pause?.();
    if (hit(14)) this.today?.();
    if (hit(6)) this.chatty?.() || this.still?.();
    if (hit(13)) this.whistle?.();
    this.pads = held;
    this.t += dt;
    const actions = primaryActions(this.mode), canSprint = actions.dash === "Sprint";
    if (!canSprint) this.dash = this.latched = false;
    const sprint = canSprint && going && !!(dash || this.dash || this.latched) && !this.spent;
    const retreat = !!actions.retreat && going && !!dash && !this.spent;
    this.fast = going && (typed ? !this.stroll : push > (this.fast ? 0.7 : 0.8));
    this.sprinting = sprint && this.mode?.name !== "ride";
    if (this.sprinting) {
      this.tried.sprint += dt;
      this.energy = max(0, this.energy - dt / LASTS * (this.tire ?? 1));
      this.winded = 0.6;
      if (!this.energy) this.spent = true, this.latched = false;
    } else if ((this.winded -= dt) < 0) this.energy = min(1, this.energy + dt / BACK);
    if (this.energy > 0.25) this.spent = false;
    const run = sprint || this.fast, aim = (speed) => {
      const v = dt * speed / max(1, Math.hypot(x, z));
      return [(cos(this.yaw) * x - sin(this.yaw) * z) * v, (-sin(this.yaw) * x - cos(this.yaw) * z) * v];
    };
    const pace = this.mode ? 1 : this.mobility?.pace ?? 1;
    const [dx, dz] = aim(sprint ? SPRINT * pace / push : run ? RUN * pace / push : WALK * min(1 / push, 1.5) || 0);
    const input = { x, z, dx, dz, run, up, down };
    if (!this.mode && !this.action && dt > 0) for (const p of this.parts) if (this.mode = p.enter?.(this, input) ?? null) break;
    if (this.mode) {
      [input.dx, input.dz] = aim(sprint ? RUN : WALK);
      input.run = sprint || retreat;
    }
    const mv = this.mode ? this.mode.step(this, input, dt) : this.advance(dt, dx, dz, run && Math.hypot(dx, dz) > WALK * dt, down ? "down" : up ? "up" : null);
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
    if (this.mode?.pose) this.mode.pose(this, dt);
    else if (name && !(name === "land" && this.speed > 1)) this.hero.act(name, this.p, edge);
    else this.hero.move(this.speed, dt);
    G.uHeroA.value.set(this.x, this.feet + 0.16, this.z, 0.17);
    G.uHeroB.value.set(this.x, this.feet + 1.5, this.z, 1);
  }
}
export {
  Player
};
