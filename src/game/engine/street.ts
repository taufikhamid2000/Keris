// Street events on the open map: the world they happen in, the guards held to one, what is said, and their figures (../street.ts).
import { CrowdView, FOLK, seeded, type Person } from "../folk";
import { HOUSE_NAMES, dayPart, household } from "../homes";
import { dayFraction } from "../daycycle";
import { DICTS, t as tr } from "../i18n";
import { PITIS_MAX } from "../trade";
import { clearContact } from "../engagement";
import { dist2D, type Vec2 } from "../logic";
import { hudMsg } from "../hudMsg";
import { STREET, Street, clearWay, type StreetCtx, type StreetKind, type StreetOpt, type StreetWorld } from "../street";
import { terrainAt } from "./shared";
import type { Game } from "./index";

/** where families live (not the shops, the stalls, the forges or the scholar's compound) */
const DWELLINGS: ReadonlySet<string> = new Set([...HOUSE_NAMES].filter((n) => n.startsWith("rumah_") && n !== "rumah_ulama"));
/** guards this near are told of; one this near with something on his mind means no event now */
const GUARD_R = 130;
const CALM_R = 45;

export const street = {
  stepStreet(this: Game, dt: number): void {
    if (this.def.world !== "melaka" || !this.crowd || !this.world?.loaded) return;
    const st = (this.street ??= new Street(this.streetWorld(), seeded(Math.floor(Math.random() * 1e9))));
    const was = st.focus();
    for (const n of st.update(dt, this.streetCtx())) this.streetNews(n, was);
    // the patrol stands over the trader: kept waiting where they are, facing him, for as long as they are at peace
    const q = st.held.length ? st.focus() : null;
    if (q)
      for (const g of this.guards)
        if (st.held.includes(g.id) && g.brain.state === "patrol") {
          g.wait = Math.max(g.wait, 0.5);
          g.yaw = Math.atan2(q.x - g.x, q.z - g.z);
        }
  },

  streetWorld(this: Game): StreetWorld {
    const w = this.world!;
    const c = this.crowd!;
    return {
      near: (x, z, r) => c.pointsNear(x, z, r),
      length: (i) => c.roadAt(i).length,
      side: (i) => c.roadAt(i).side ?? FOLK.side,
      spot: (i, s, side) => c.spotOn(i, s, side),
      ground: terrainAt,
      clear: (a, b) => clearContact(a, b, this.solid),
      walk: (a, b) => clearWay(a, b, this.solid, terrainAt),
      dry: (x, z) => w.waterLevel(x, z) === null,
      homes: (x, z, r) => w.housesNear(x, z, r, DWELLINGS).filter((h) => h.i !== this.homes?.own && household(h) > 0),
    };
  },

  streetCtx(this: Game): StreetCtx {
    const p = this.p;
    const near = this.guards.filter((g) => dist2D(g, p) < GUARD_R);
    const hunted = near.some((g) => !g.dead && g.stun <= 0 && dist2D(g, p) < CALM_R && (g.brain.state !== "patrol" || g.meter > 0.15));
    return {
      p,
      onFoot: !this.mounted && !this.climb && !this.leap && !this.carrying && p.grounded,
      hop: !this.mounted && !this.climb && !this.leap && !this.carrying && !p.grounded,
      calm: !hunted && !this.rest && !this.fishing && !this.forcing && !this.hidden && !this.chat && Math.abs(p.y - terrainAt(p.x, p.z)) < 1,
      danger: !!this.hostileNear(16),
      part: dayPart(dayFraction(this.dayT)),
      guards: near.map((g) => ({ id: g.id, x: g.x, z: g.z, free: !g.dead && g.stun <= 0 && g.brain.state === "patrol" })),
    };
  },

  /** Something happened: called out in the street, or told in a line. `was`: where it led before. */
  streetNews(this: Game, n: string, was: Vec2 | null): void {
    const said = `street.talk.${n}`;
    if (said in DICTS.ms) {
      const text = tr(this.lang, said);
      this.talk = { text, t: 2.2 + text.length * 0.045, pri: 1 };
    }
    if (`street.toast.${n}` in DICTS.ms) this.toast(hudMsg(`street.toast.${n}`));
    if (n === "anak.home") this.streetPay(STREET.pay.anak);
    // the way home was marked for the player: lifted again, unless they have marked somewhere else
    if ((n === "anak.home" || n === "anak.neighbour") && was && this.dest && dist2D(this.dest, was) < 1) this.setDestination(null);
    this.hudTimer = 0;
  },

  streetPay(this: Game, n: number): void {
    if (n <= 0) return;
    this.setW({ ...this.wallet, pitis: Math.min(PITIS_MAX, this.wallet.pitis + n) });
    this.toast(hudMsg("street.toast.pay", { n }));
  },

  /** Speak to one of them. False when they are none of the event's. */
  talkStreet(this: Game, q: Person): boolean {
    const st = this.street;
    const role = st?.roleOf(q);
    if (!st || !role) return false;
    const r = st.speak(q);
    const p = this.p;
    this.standStill();
    q.yaw = Math.atan2(p.x - q.x, p.z - q.z);
    p.yaw = Math.atan2(q.x - p.x, q.z - p.z);
    this.chat = { who: q, as: `street.who.${role}`, kind: "folk", shop: null, house: -1, opts: r.opt ? [r.opt, "bye"] : ["bye"], sel: 0, line: [hudMsg(`street.${r.line}`)], panel: null };
    this.streetPay(r.pay);
    this.hudTimer = 0;
    return true;
  },

  pickStreet(this: Game, o: StreetOpt): void {
    const c = this.chat;
    const r = c && this.street?.answer(o);
    if (!c || !r) return;
    c.line = [hudMsg(`street.${r.line}`)];
    c.opts = ["bye"];
    c.sel = 0;
    this.streetPay(r.pay);
    const home = o === "walk" && this.street!.focus();
    if (home) this.setDestination(home.x, home.z);
  },

  /** the HUD's line on what is happening near by ("" when nothing is, or the player has walked on) */
  streetGoal(this: Game): string {
    return this.streetMark() ? hudMsg(`street.goal.${this.street!.phase}`) : "";
  },

  /** where it is, for the minimap */
  streetMark(this: Game): Vec2 | null {
    const st = this.street;
    const at = st?.focus();
    return at && (st!.phase === "walk" || dist2D(at, this.p) < 80) ? at : null;
  },

  /** Draw its people; the figures are made the first time there is anyone to draw. */
  syncStreet(this: Game, dt: number): void {
    const st = this.street;
    if (!st || (!this.streetView && !st.people.some((q) => q))) return;
    if (!this.streetView) {
      this.streetView = new CrowdView(this.rigs.pendekar ?? null, 41, { woman: this.rigs.perempuan });
      this.scene.add(this.streetView.root);
    }
    this.streetView.sync(st.people, dt, this.p);
  },

  /** Test hook: begin one now (from the console: __keris.tryStreet("pencuri")). False when there is no place for it here. */
  tryStreet(this: Game, k: StreetKind): boolean {
    const ok = !!this.street?.begin(k, this.streetCtx());
    if (ok) this.streetNews(`${k}.start`, null);
    return ok;
  },
};

export type StreetSystem = typeof street;
