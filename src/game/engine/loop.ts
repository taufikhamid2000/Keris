// One step of play.
import { exitAt } from "../worldgraph";
import { CROUCH_H, PLAYER_R, lowOverhead, pushOut } from "../body";
import { clamp, dist2D, leapHeight, noiseRadius, wrapAngle, yawTo } from "../logic";
import { KICK, landDip, landTrauma } from "../feel";
import { stepPhase, stepSurface, stepVolume } from "../gameplayAudio";
import { shadowOnScreen } from "../wayang";
import { TIDE } from "../tide";
import { hudMsg } from "../hudMsg";
import { TENAGA, stepStamina } from "../stamina";
import { landVolume } from "../moveSounds";
import { SWIM, ROLL, groundHeight, terrainAt } from "./shared";
import type { Game } from "./index";

export const loop = {
  update(this: Game, dt: number): void {
    // answering a penjaga pintu, or talking or trading: the world holds still until the player is done
    if (this.pantun.choosing || this.chat) {
      // (a notice is not left hanging over the face for the whole talk)
      this.toastT = Math.max(0, this.toastT - dt);
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.05;
        this.cb.onHud(this.buildHud());
      }
      return;
    }
    if (this.world && !this.worldTick()) {
      // held: the screen must still say why (the loading overlay is drawn from the HUD)
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.08;
        this.cb.onHud(this.buildHud());
      }
      return;
    }
    this.run.time += dt;
    this.tideTick();
    this.toastT = Math.max(0, this.toastT - dt);
    this.knifeCd = Math.max(0, this.knifeCd - dt);
    if (this.roll) {
      this.roll.t += dt;
      if (this.roll.t >= ROLL.dur) {
        this.roll = null;
        this.rollCd = ROLL.cd;
      }
    } else this.rollCd = Math.max(0, this.rollCd - dt);
    const L = this.level;
    const p = this.p;
    this.reveal();
    this.checkKitab(dt);
    this.chatter(dt);
    this.pantun.update(dt, this.p, this.guards);
    // ---- alam ghaib: Mata Helang burns semangat; the bunian paths are solid while it is open (or while stood on)
    const gh = this.ghaib.step(dt, this.eagle, p, L.colliders);
    this.eagle = gh.open;
    if (gh.say) this.toast(gh.say);

    // ---- player movement
    // WASD or the arrow keys (Steam Deck's desktop layout sends arrows from the left stick)
    const k = this.keys;
    let fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    let str = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    let len = Math.hypot(fwd, str);
    // keyboard wins, then the touch joystick, then the gamepad stick
    const tm = this.touchMove.x !== 0 || this.touchMove.y !== 0 ? this.touchMove : this.padMove;
    const asleep = !!this.rest?.sleep;
    const touchActive = !asleep && len === 0 && (tm.x !== 0 || tm.y !== 0);
    if (touchActive) {
      fwd = tm.y;
      str = tm.x;
      len = Math.hypot(fwd, str); // normalised below: direction only, gait is walk or run like the keyboard
    }
    if (asleep) fwd = str = len = 0;
    if (len > 0) {
      fwd /= len;
      str /= len;
    }
    const crouched = this.crouched;
    const held = !asleep && (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || (touchActive && tm.run));
    p.running = held && !crouched && !this.carrying && !this.swing && this.charge === null && len > 0;

    // stamina: spent by a sprint on foot, or by the horse's; what is not at it gets its breath back
    const afoot = !this.boat && !this.horse && !this.swim && !this.kuncian && !this.leap && !this.climb && !this.roll;
    let sprinting = stepStamina(this.tenaga, TENAGA.kaki, held && !this.boat && !this.horse, p.running && afoot, dt);
    for (const h of this.horses) if (h !== this.horse && h.tenaga) stepStamina(h.tenaga, TENAGA.kuda, false, false, dt);

    if (this.tenaga.blown && !this.blownHeard) this.playCue?.("winded");
    this.blownHeard = this.tenaga.blown;

    let walked = 0;
    if (this.boat) {
      p.running = false;
      this.paddle(dt, fwd, str, len, held);
    } else if (this.horse) {
      this.ride(dt, fwd, str, len, held);
      // a gallop is as loud as a run, and a horse at full stretch as a sprint
      p.running = this.horse.speed > this.horse.spec.walk + 1;
      sprinting = this.horse.speed > this.horse.spec.gallop + 0.5;
    } else if (this.swim) {
      this.swimMove(dt, fwd, str, len);
    } else if (this.kuncian) {
      this.stepLock(dt);
      p.moving = p.running = false;
    } else if (this.leap) {
      const l = this.leap;
      l.t += dt;
      const k = clamp(l.t / l.dur, 0, 1);
      const e = k * (2 - k);
      const g = l.guard;
      // land just behind the guard, following him if he keeps walking
      const tx = g.x - Math.sin(g.yaw) * 0.5;
      const tz = g.z - Math.cos(g.yaw) * 0.5;
      p.x = l.from.x + (tx - l.from.x) * e;
      p.z = l.from.z + (tz - l.from.z) * e;
      p.y = leapHeight(l.from.y, g.y, k);
      p.yaw = yawTo(p, g);
      if (k >= 1) {
        this.leap = null;
        p.y = g.y;
        p.vy = 0;
        p.grounded = true;
        if (!g.dead) this.killGuard(g, "air", KICK.air);
      }
      p.moving = false;
    } else if (this.climb) {
      const c = this.climb;
      c.t += dt;
      const k = clamp(c.t / c.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      p.x = c.from.x + (c.to.x - c.from.x) * e;
      p.z = c.from.z + (c.to.z - c.from.z) * e;
      // rise first, then pull forward
      const rise = clamp(k * 1.6, 0, 1);
      p.y = c.from.y + (c.to.y - c.from.y) * rise;
      if (k >= 1) {
        this.climb = null;
        p.vy = 0;
        p.grounded = true;
      }
      p.moving = false;
    } else {
      const from = { x: p.x, z: p.z };
      const speed = (this.swing || this.charge !== null ? 1.0 : this.carrying ? 2.2 : crouched ? 1.7 : sprinting ? TENAGA.kaki.speed : p.running ? 6.2 : 3.4) * (this.mudUnderfoot ? TIDE.mudSpeed : 1) * this.ghaib.speedMul(this.eagle);
      const fx = Math.sin(this.camYaw);
      const fz = Math.cos(this.camYaw);
      const rx = -Math.cos(this.camYaw);
      const rz = Math.sin(this.camYaw);
      const mx = fx * fwd + rx * str;
      const mz = fz * fwd + rz * str;
      p.moving = len > 0 || !!this.roll;
      if (this.roll) {
        const r = this.roll;
        const sp = ROLL.speed * (1 - (0.5 * r.t) / ROLL.dur);
        p.x += r.dx * sp * dt;
        p.z += r.dz * sp * dt;
        p.yaw = Math.atan2(r.dx, r.dz);
      } else if (p.moving) {
        this.moveDir = { x: mx, z: mz };
        const target = Math.atan2(mx, mz);
        p.yaw += clamp(wrapAngle(target - p.yaw), -12 * dt, 12 * dt);
        p.x += mx * speed * dt;
        p.z += mz * speed * dt;
      } else if (this.gest) {
        // standing, the player turns to what they throw at or reach for
        p.yaw += clamp(wrapAngle(this.gest.yaw - p.yaw), -14 * dt, 14 * dt);
      }
      // on foot the player ducks under what is low (lowOverhead holds the crouch while they are there)
      pushOut(p, PLAYER_R, this.solid, p.y, CROUCH_H);
      // walking (or dropping) into a river or pool starts a swim; carrying a body, the bank stops you as before
      if (this.intoWater(p.x, p.z) && !this.carrying && !this.roll && p.y < this.waterY(p.x, p.z) + SWIM.maxEntryY) {
        this.enterWater();
        this.applyBounds();
      } else this.applyBounds(from);

      // vertical
      p.vy -= 20 * dt;
      p.y += p.vy * dt;
      const g = this.mudGround(p.x, p.z, groundHeight(p.x, p.z, p.y, this.solid));
      if (p.y <= g) {
        // landing weight: a hop barely dips the view, a drop off a roof settles hard
        if (!p.grounded && p.vy < -4) {
          this.feel.kick({ dip: landDip(-p.vy), trauma: landTrauma(-p.vy) });
          this.playCue?.("land", landVolume(-p.vy));
        }
        p.y = g;
        p.vy = 0;
        p.grounded = true;
      } else if (p.y > g + 0.05) p.grounded = false;

      // holding Space against a wall climbs it (not once in the water: out of it only at a press, tryJumpOrClimb)
      if (this.keys.has("Space") && p.moving && !this.swim) this.tryClimb();
      if (this.playCue && afoot && p.grounded && p.moving && !this.swim && !this.climb) walked = dist2D(from, p);
    }

    this.lowCeiling = this.phase === "playing" && !this.horse && !this.swim && lowOverhead(p, this.solid);

    // ---- hiding
    this.hidden = !!this.swim?.under || L.hides.some((h) => p.y < 1 && dist2D(p, h) < h.r);
    this.chron.tick(this.run.time, { x: p.x, y: p.y, z: p.z, hidden: this.hidden, swim: !!this.swim, dive: !!this.swim?.under, horse: !!this.horse, boat: !!this.boat, hp: this.hp });
    // wayang: near a blencong the player's shadow is thrown large on the screen, where guards see it
    this.shade = shadowOnScreen(this.def.wayang, p, this.hidden || !!this.swim);
    this.dalang.tick(dt, this.shade);

    // ---- noise
    const stance = { crouched, running: p.running, sprinting };
    if (this.playCue) {
      this.stepPhase = stepPhase(this.stepPhase, walked, stance);
      if (this.stepPhase >= 1) {
        this.stepPhase %= 1;
        this.playCue(stepSurface(p.y, terrainAt(p.x, p.z)), stepVolume(stance));
      }
    }
    const nr = this.hidden ? 0 : noiseRadius(stance, p.moving && p.grounded) * this.mods.noise * (this.mudUnderfoot ? TIDE.mudNoise : 1) * this.hearMul;
    if (nr > 0) for (const g of this.guards) if (!g.dead && dist2D(g, p) < nr * (Math.abs(g.y - p.y) > 2 ? 0.5 : 1)) this.hear(g, p);

    // ---- guards
    this.stepKapitan();
    for (const g of this.guards) this.updateGuard(g, dt, stance);
    this.stepCrowd(dt);
    this.stepHomes(dt);
    this.stepFauna(dt);
    this.stepCalled(dt);
    this.stepBoatCalled(dt);
    this.stepStops(dt);
    this.stepJobs();
    this.stepTorches(dt);
    this.stepPrayer(dt);
    this.stepSilat(dt);
    this.stepFishing(dt);
    this.stepDestination();
    this.stepRest(dt);
    this.stepGrill();

    // ---- fighting
    this.stepCombat(dt);
    if (this.hp <= 0) {
      this.setPhase("lost", "slain");
      return;
    }

    if (this.detected) {
      this.setPhase("lost", "detected");
      return;
    }

    // ---- escape
    if (this.objective === "escape" && dist2D(p, L.exit) < (this.boat ? 3.5 : this.horse ? 3 : 2.4)) {
      this.setPhase("won");
      return;
    }

    // ---- gates to neighbouring maps: stand in one for a beat; the swap runs at the end of the frame
    this.gateCd = Math.max(0, this.gateCd - dt);
    this.gateFade = Math.max(0, this.gateFade - dt / 0.4);
    let gate = this.gateCd > 0 || this.climb || this.leap ? null : exitAt(this.def.id, p.x, p.z);
    if (gate && !this.gateOpen(gate.to)) {
      // a locked gate: say so once per visit, never travel
      if (this.gateLockedAt !== gate.id) this.toast(hudMsg("play.toast.gateLocked"));
      this.gateLockedAt = gate.id;
      gate = null;
    } else if (!gate) this.gateLockedAt = null;
    if (gate && !this.pendingTravel) {
      this.gateDwell = gate === this.gateNow ? this.gateDwell + dt : dt;
      this.gateNow = gate;
      if (this.gateDwell >= 0.6) this.pendingTravel = gate;
    } else {
      this.gateDwell = 0;
      this.gateNow = null;
    }
    if (this.gateNow || this.gateFade > 0 || this.rest?.sleep) this.hudTimer = 0;

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.08;
      this.cb.onHud(this.buildHud());
    }
  },
};

export type LoopSystem = typeof loop;
