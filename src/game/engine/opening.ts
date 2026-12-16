// The opening cutscene and the camera behind the title screen.
import { advanceIntro, cameraAt, captionAt, fadeAt, skipIntro, startIntro } from "../intro";
import { harbourDrift, hillOrbit } from "../menuCamera";
import { type IntroView } from "./types";
import type { Game } from "./index";

export const opening = {
  // ------------------------------------------------------------------ public API

  /** Play the intro cutscene. The caller reacts to onIntroEnd with start() or showTitle(). */
  playIntro(this: Game, reduced = false): void {
    this.resetWorld();
    this.intro = startIntro(reduced);
    this.introKey = "";
    this.setPhase("intro");
    this.stepIntro(0);
  },

  /** Skip (or finish) the intro now. Safe to call at any time and more than once. */
  skipIntro(this: Game): void {
    if (this.phase === "intro" && this.boat) return this.finishFerry();
    if (this.phase !== "intro" || !this.intro) return;
    this.intro = skipIntro(this.intro);
    this.finishIntro();
  },

  /** Back to the title screen (after a replayed intro). */
  showTitle(this: Game): void {
    this.intro = null;
    this.resetWorld();
    this.setPhase("title");
  },

  /** Test hook: jump the cutscene to time t. */
  debugIntroSeek(this: Game, t: number): void {
    if (this.phase === "intro" && this.intro) this.intro = { ...this.intro, t };
  },

  finishIntro(this: Game): void {
    const s = this.intro;
    if (!s || !s.done) return;
    this.intro = null;
    this.cb.onIntroEnd?.(s.skipped);
  },

  stepIntro(this: Game, dt: number): void {
    if (this.boat) return this.stepFerry(dt);
    if (!this.intro) return;
    this.intro = advanceIntro(this.intro, dt);
    const { t, reduced } = this.intro;
    const c = cameraAt(t, reduced);
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.look);
    const cap = captionAt(t, reduced, this.lang);
    const view: IntroView = { text: cap?.text ?? "", opacity: cap ? cap.opacity : 0, fade: fadeAt(t, reduced) };
    const key = `${view.text}|${view.opacity.toFixed(2)}|${view.fade.toFixed(2)}`;
    if (key !== this.introKey) {
      this.introKey = key;
      this.cb.onIntro?.(view);
    }
    if (this.intro.done) this.finishIntro();
  },

  attractCamera(this: Game): void {
    const w = this.world;
    if (w?.ready) {
      // the open map: a slow high circle round Bukit Melaka, looking down over the Istana, the town and the river
      const { pos, look } = hillOrbit(this.time);
      const y = Math.max(pos.y, w.ground(pos.x, pos.z) + 30);
      this.camera.position.set(pos.x, y, pos.z);
      this.camera.lookAt(look.x, w.ground(look.x, look.z) + look.y, look.z);
      return;
    }
    const { pos, look } = harbourDrift(this.time);
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.camera.lookAt(look.x, look.y, look.z);
  },
};

export type OpeningSystem = typeof opening;
