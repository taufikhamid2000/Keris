// Keyboard, mouse, touch and controller input, and the settings that shape it.
import { clamp } from "../logic";
import { isSkipKey } from "../intro";
import { TOOLS } from "../tools";
import { ctxFromHud, padCircle, padCross, padExtra } from "../context";
import { padCapture, padSlot, padStyle, translateKey, PAD_VIEW, type KeyBinds, type PadBinds } from "../controls";
import { PAD_CIRCLE, PAD_CONFIRM, PAD_CROSS, PAD_DOWN, PAD_KEYS, PAD_TOOL, PAD_WHEEL_HOLD, PAD_LOOK_RATE, PAD_RUN, PAD_START, PAD_TAB_NEXT, PAD_TOUCHPAD, PAD_TAB_PREV, PAD_UP, diffButtons, pickPad, readPad } from "../gamepad";
import type { Game } from "./index";

export const input = {
  bindEvents(this: Game): void {
    const el = this.renderer.domElement;
    const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void, target: Window = window) => {
      target.addEventListener(t, fn as EventListener);
      this.disposers.push(() => target.removeEventListener(t, fn as EventListener));
    };
    on("resize", () => this.onResize());
    on("keydown", (e) => {
      if (e.code === "F3" && this.navDbg) {
        e.preventDefault();
        this.navDbg.toggle();
        return;
      }
      if (this.phase === "intro") {
        if (isSkipKey(e.code)) {
          e.preventDefault();
          if (!e.repeat) this.skipIntro();
        }
        return;
      }
      if (this.phase !== "playing") return;
      const code = translateKey(this.keyBinds, e.code);
      if ([e.code, code].some((c) => c && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(c))) e.preventDefault();
      if (e.repeat || !code) return;
      this.pressKey(code);
    });
    on("keyup", (e) => {
      const code = translateKey(this.keyBinds, e.code);
      if (code) this.releaseKey(code);
    });
    // mouse look needs the pointer captured; after an intro that ended on its own there was no click to do it
    el.addEventListener("click", () => {
      if (this.phase === "playing" && document.pointerLockElement !== el) this.lock();
    });
    on("mousedown", (e) => {
      if (this.phase !== "playing" || document.pointerLockElement !== el) return;
      if (e.button === 0) this.pressKey("Mouse0");
      if (e.button === 2) this.pressKey("Mouse2");
    });
    on("mouseup", (e) => this.keys.delete(`Mouse${e.button}`));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    on("blur", () => {
      this.keys.clear();
      this.wheel = null;
    });
    on("mousemove", (e) => {
      if (this.phase === "playing" && document.pointerLockElement === el) this.look(e.movementX, e.movementY);
    });
    const lockChange = () => {
      if (document.pointerLockElement === el) this.lockedOnce = true;
      else if (this.lockedOnce && this.phase === "playing") this.pause();
    };
    document.addEventListener("pointerlockchange", lockChange);
    this.disposers.push(() => document.removeEventListener("pointerlockchange", lockChange));
    const vis = () => {
      if (document.hidden && this.phase === "playing") this.pause();
    };
    document.addEventListener("visibilitychange", vis);
    this.disposers.push(() => document.removeEventListener("visibilitychange", vis));
  },

  onResize(this: Game): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    // the High look's pictures match the canvas pixel for pixel
    this.post?.setSize(this.renderer.domElement.width, this.renderer.domElement.height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // a resize clears the canvas: paused, draw the still world again
    this.stillFrames = 0;
  },

  /** Mouse and touch look settings: sensitivity multiplier and inverted vertical look. */
  setLookSettings(this: Game, sens: number, invertY: boolean, autoCam = true): void {
    this.lookSens = Number.isFinite(sens) && sens > 0 ? sens : 1;
    this.invertY = invertY;
    this.autoCam = autoCam;
  },

  /** the player's own bindings, inverted horizontal look, and the controller's look speed and dead zone */
  setControls(this: Game, c: { keys: KeyBinds; pad: PadBinds; invertX: boolean; padSens: number; deadzone: number }): void {
    this.keyBinds = c.keys;
    this.padBinds = c.pad;
    this.invertX = c.invertX;
    this.padSens = c.padSens;
    this.deadzone = c.deadzone;
    this.keys.clear();
  },

  lock(this: Game): void {
    if (this.touch) return;
    try {
      const r = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch {
      /* pointer lock unavailable (e.g. headless); keyboard still works */
    }
  },

  /** Key press as the keyboard handler sees it. Touch buttons call this with the same codes (KeyE, KeyQ, KeyF, KeyV, KeyC, KeyR, KeyX, Space). */
  pressKey(this: Game, code: string): void {
    if (this.phase !== "playing") return;
    if (this.pantun.choosing) {
      this.pantun.key(code, this.p, this.guards);
      this.hudTimer = 0;
      return;
    }
    if (this.chat) {
      this.chatKey(code);
      this.hudTimer = 0;
      return;
    }
    this.keys.add(code);
    // asleep: nothing is done, but what is still held on waking counts (as a direction does)
    if (this.rest?.sleep) return;
    if (code === "KeyT") this.tryTalk();
    // any other key stands a resting player up
    if (this.rest && code !== "KeyZ") this.rest = null;
    if (code === "KeyZ") this.tryRest();
    // both hands are full while a lock is on
    if (this.kuncian && ["KeyE", "Mouse0", "KeyR", "Mouse2", "KeyX", "KeyF", "KeyG", "KeyH", "KeyQ", "Space"].includes(code)) return;
    if (code === "KeyG") {
      if (this.horse || this.boat) this.toggleAutoRide();
      else this.fishKey();
    }
    if (code === "KeyH") this.callMount();
    if (code === "KeyB") this.switchWeapon();
    if (code === "KeyE" || code === "Mouse0") this.tryTakedown();
    if (code === "KeyR" || code === "Mouse2") this.tryParry();
    if (code === "KeyX") this.tryRoll();
    if (code === "KeyQ") this.useTool();
    if (code === "Tab") this.wheel = { x: 0, y: 0, sel: this.tool };
    if (code === "Digit1" || code === "Digit2" || code === "Digit3" || code === "Digit4" || code === "Digit5") this.pickTool(TOOLS[Number(code.slice(5)) - 1].id);
    if (code === "ToolPrev" || code === "ToolNext") {
      const i = TOOLS.findIndex((t) => t.id === this.tool);
      this.pickTool(TOOLS[(i + (code === "ToolNext" ? 1 : TOOLS.length - 1)) % TOOLS.length].id);
    }
    if (code === "KeyF") this.tryCarry();
    if (code === "KeyV") this.eagle = !this.eagle;
    if (code === "KeyC") this.crouchToggle = !this.crouchToggle;
    if (code === "Space") this.tryJumpOrClimb();
  },

  releaseKey(this: Game, code: string): void {
    this.keys.delete(code);
    if (code === "Tab" && this.wheel) {
      const sel = this.wheel.sel;
      this.wheel = null;
      this.pickTool(sel);
    }
  },

  /** Analog movement from the touch joystick: x strafe, y forward, both -1..1 already deadzoned. */
  setTouchMove(this: Game, x: number, y: number, run: boolean): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
    this.touchMove.run = run;
  },

  look(this: Game, dx: number, dy: number): void {
    if (this.chat) return;
    if (this.pantun.choosing) {
      this.pantun.look(dy);
      return;
    }
    if (this.wheel) {
      // the wheel takes the mouse / right stick: point at a slot (up: knife, then clockwise)
      const w = this.wheel;
      w.x += dx;
      w.y += dy;
      const m = Math.hypot(w.x, w.y);
      if (m > 120) {
        w.x *= 120 / m;
        w.y *= 120 / m;
      }
      if (m > 30) {
        const a = (Math.atan2(w.x, -w.y) + Math.PI * 2) % (Math.PI * 2);
        const sel = TOOLS[Math.round(a / ((Math.PI * 2) / TOOLS.length)) % TOOLS.length].id;
        if (sel !== w.sel) {
          w.sel = sel;
          this.hudTimer = 0;
        }
      }
      return;
    }
    const k = 0.0022 * this.lookSens;
    if (dx || dy) this.lookIdle = 0;
    this.camYaw -= dx * k * (this.invertX ? -1 : 1);
    this.camPitch = clamp(this.camPitch + dy * k * (this.invertY ? -1 : 1), -0.25, 1.2);
  },

  /** Gamepad buttons act as their key codes; sticks move and look. Polled each frame (the Gamepad API has no input events). */
  pollPad(this: Game, dt: number): void {
    const pad = typeof navigator !== "undefined" && navigator.getGamepads ? pickPad([...navigator.getGamepads()]) : null;
    const s = pad ? readPad(pad, this.deadzone) : null;
    const raw = diffButtons(this.padPrev, s?.buttons ?? []);
    this.padPrev = s?.buttons ?? [];
    if (pad && s && (raw.down.length || Math.hypot(s.move.x, s.move.y) > 0.5 || Math.hypot(s.look.x, s.look.y) > 0.25)) this.cb.onPadUse?.(padStyle(pad.id));
    // in play the player's own layout applies; menus keep the buttons where they are printed
    const slot = (i: number) => padSlot(this.padBinds, i);
    const playing = this.phase === "playing";
    const down = playing ? raw.down.map(slot) : raw.down;
    for (const i of raw.up.map(slot)) {
      if (i === PAD_TOOL) {
        const r = this.padTool;
        this.padTool = null;
        if (r?.wheel) this.releaseKey("Tab");
        else if (r) this.pressKey("ToolNext");
        continue;
      }
      const held = this.padHeld.release(i);
      if (held) this.releaseKey(held);
    }
    this.padMove = { x: 0, y: 0, run: false };
    if (!s) return;
    const pressed = (i: number) => down.includes(i);
    if (this.phase === "intro") {
      if (pressed(PAD_CONFIRM) || pressed(PAD_START)) this.skipIntro();
      return;
    }
    if (this.phase !== "playing") {
      if (padCapture.on) return;
      if (down.length && this.cb.onPadAny?.()) return;
      if (pressed(PAD_CIRCLE)) this.cb.onPadBack?.();
      if (pressed(PAD_UP)) this.cb.onPadNav?.(-1);
      if (pressed(PAD_DOWN)) this.cb.onPadNav?.(1);
      if (PAD_TAB_PREV.some(pressed)) this.cb.onPadTab?.(-1, pressed(PAD_TAB_PREV[0]));
      if (PAD_TAB_NEXT.some(pressed)) this.cb.onPadTab?.(1, pressed(PAD_TAB_NEXT[0]));
      if (pressed(PAD_CONFIRM) || pressed(PAD_START)) this.cb.onPadConfirm?.();
      return;
    }
    if (pressed(PAD_START)) {
      this.pause();
      this.cb.onPadOptions?.();
      return;
    }
    if (raw.down.includes(PAD_TOUCHPAD)) {
      this.pause(); // the pause screen opens on the map
      return;
    }
    const choosing = this.pantun.choosing || !!this.chat;
    if (choosing && pressed(PAD_DOWN)) this.pressKey("PadDown");
    const hud = this.buildHud();
    const ctx = ctxFromHud(hud);
    for (const i of down) {
      if (i === PAD_TOOL) {
        this.padTool = { t: this.time, wheel: false };
        continue;
      }
      let code: string | undefined = PAD_KEYS[i];
      if (i === PAD_CROSS) code = choosing ? "Space" : padCross(ctx);
      else if (i === PAD_CIRCLE) code = choosing ? "KeyX" : padCircle(ctx);
      else if (choosing && i === PAD_UP) code = "ArrowUp";
      else if (!choosing && i === PAD_UP) code = "KeyT"; // d-pad up: talk to whoever is near
      else if (!choosing && i === PAD_DOWN) code = "KeyH"; // d-pad down: whistle for your horse
      else if (!choosing && i === PAD_VIEW) code = padExtra(hud.use ?? []);
      if (code) this.pressKey(this.padHeld.press(i, code));
    }
    if (this.padTool && !this.padTool.wheel && this.time - this.padTool.t >= PAD_WHEEL_HOLD) {
      this.padTool.wheel = true;
      this.pressKey("Tab");
    }
    this.padMove = { ...s.move, run: s.buttons.some((on, i) => on && PAD_RUN.includes(slot(i))) };
    // the stick has its own speed, apart from the mouse and touch one that look() applies
    const rate = PAD_LOOK_RATE * dt * (this.wheel ? 1 : this.padSens / this.lookSens);
    if (s.look.x || s.look.y) this.look(s.look.x * rate, s.look.y * rate);
  },
};

export type InputSystem = typeof input;
