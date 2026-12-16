// Tenaga: the stamina a sprint runs on, for the player on foot and for a horse. Walking, running and galloping are free;
// the run button tapped twice and held sprints while it lasts. A roll, a climb and a heavy strike take some of the
// player's too. Run dry, he (or the horse) is blown until some of it has come back: no sprint, no roll, a heavy strike
// comes out light and a climb goes slowly (never refused, so he is not left in the water or at the foot of a wall). One state each, kept by the engine; rules and numbers here.

export interface Stamina {
  /** seconds of double recovery from a cooked meal, in active play */
  fed?: number;
  /** what is left, 0..1 */
  left: number;
  /** seconds until it starts to come back */
  wait: number;
  /** run dry, and not yet back to `again` */
  blown: boolean;
  /** sprinting now */
  sprint: boolean;
  /** the run button is held, and since when it was let go (s) */
  held: boolean;
  since: number;
  /** this hold of the button came of a double tap */
  twice: boolean;
}

export interface StaminaSpec {
  /** top speed (m/s) */
  speed: number;
  /** seconds a full one lasts, and to fill it from empty at rest (or a walk) and at a run */
  last: number;
  rest: number;
  run: number;
  /** seconds after a sprint before it starts to fill, and how much a blown one needs to sprint again */
  wait: number;
  again: number;
}

/** on foot (a run is 6.2 m/s), and a horse (a gallop is 9) */
export const TENAGA: Record<"kaki" | "kuda", StaminaSpec> = {
  kaki: { speed: 8.2, last: 6, rest: 5, run: 14, wait: 0.8, again: 0.35 },
  kuda: { speed: 11.5, last: 12, rest: 9, run: 24, wait: 1, again: 0.35 },
};

/** what else takes the player's stamina, as shares of a full one: a roll, a heavy strike, each metre climbed */
export const COST = { roll: 0.2, heavy: 0.25, climb: 0.05 };
/** a blown climber takes this many times as long */
export const BLOWN_CLIMB = 1.6;

/** the second press comes this soon after the first is let go (s); sooner than `min` is a thumb trembling at the stick's edge */
export const TWICE = { min: 0.04, max: 0.35 };

export const newStamina = (): Stamina => ({ left: 1, wait: 0, blown: false, sprint: false, held: false, since: Infinity, twice: false });

/**
 * One step. `held`: the run button (or the stick at its edge); `going`: running or galloping, so able to sprint. Returns
 * whether it sprints now.
 */
export function stepStamina(s: Stamina, spec: StaminaSpec, held: boolean, going: boolean, dt: number): boolean {
  const fed = Math.min(dt, s.fed ?? 0);
  if (s.fed) s.fed -= fed;
  if (held && !s.held) s.twice = s.since >= TWICE.min && s.since <= TWICE.max;
  else if (!held) {
    // the frame it is first seen let go counts for its own length: on a slow phone there may be no other
    s.since = (s.held ? 0 : s.since) + dt;
    s.twice = false;
  }
  s.held = held;
  s.sprint = s.twice && going && !s.blown && s.left > 0;
  if (s.sprint) {
    s.left = Math.max(0, s.left - dt / spec.last);
    s.wait = spec.wait;
    if (s.left === 0) {
      s.blown = true;
      // it takes a new double tap to go again
      s.twice = false;
    }
    return true;
  }
  const extra = Math.max(0, fed - s.wait);
  s.wait = Math.max(0, s.wait - dt);
  if (s.wait === 0) s.left = Math.min(1, s.left + (dt + extra) / (going ? spec.run : spec.rest));
  if (s.left >= spec.again) s.blown = false;
  return false;
}

/** Take `cost` for something done at once. The last of it will do for a whole one; false, and nothing taken, when he is blown. */
export function spend(s: Stamina, cost: number): boolean {
  if (s.blown) return false;
  s.left = Math.max(0, s.left - cost);
  s.wait = TENAGA.kaki.wait;
  if (s.left < 1e-6) {
    s.left = 0;
    s.blown = true;
    s.twice = false;
  }
  return true;
}
