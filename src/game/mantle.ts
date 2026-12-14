// The player's body over a ledge and on landing: how far in each part of the climb is, worked out from how far the
// climb has gone and how high the feet are against the ledge, so the hands leave it and the feet find it where they
// really are. Pure numbers (no three.js): gesture.ts puts them on the bones. Only the figure moves; where the player
// is, and how long the climb takes, stay the engine's own.

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

export const MANTLE = {
  /** hip height standing (m) */
  hip: 0.95,
  /** how far behind the ledge's edge the hips hang until they are over the top of it (m) */
  hang: 0.25,
  /** how far down the knees take the body as the feet arrive (m) */
  sink: 0.18,
  /** the most the back leans over the hands (radians) */
  lean: 0.7,
  /** how far the back bends for each metre the knees give (radians) */
  fold: 1.4,
};

/** A foot on its way from hanging to standing on the ledge: up over the edge first, then ahead (each 0..1). */
export interface Step {
  up: number;
  ahead: number;
}

export interface MantlePose {
  /** the whole pose over the clip, eased in as the climb starts */
  w: number;
  /** how far the hands are on the edge */
  hands: number;
  /** the back leaning forward (radians) */
  lean: number;
  /** the hips lowered (m) */
  drop: number;
  /** the hips' way from hanging outside the edge (0) to their own place over the feet (1) */
  over: number;
  lead: Step;
  trail: Step;
}

const stepAt = (u: number): Step => ({ up: ease(u / 0.6), ahead: ease((u - 0.3) / 0.7) });

/** `k` 0..1 through the climb, `t` seconds in, `rise` from where the feet were to the ledge, `under` the feet below it now. */
export function mantlePose(k: number, t: number, rise: number, under: number): MantlePose {
  const drop = MANTLE.sink * ease((k - 0.35) / 0.35);
  // the climb rises in its first 1 / 1.6: when the hips come level with the top
  const level = Math.max(0, (1 - MANTLE.hip / Math.max(0.1, rise)) / 1.6);
  // the first foot goes up once the hips are well over the edge (the feet are level with it at k = 1 / 1.6)
  const from = Math.min(0.5, Math.max(0.08, (1 - 0.65 / Math.max(0.1, rise)) / 1.6));
  // over the hands while they push, and at the end no more than the landing's own fold
  const push = ease((1.3 - under) / 0.7) * (1 - ease((k - 0.6) / 0.35));
  return {
    w: ease(t / 0.12),
    // a longer way for them than for the rest, from the hips to over the head; off again at the end of their reach
    hands: ease((under - 0.35) / 0.45) * ease(t / 0.24),
    lean: MANTLE.lean * push * ease(k / 0.2) + MANTLE.fold * drop * (1 - push),
    drop,
    over: ease((k - level) / (0.92 - level)),
    lead: stepAt((k - from) / (0.68 - from)),
    trail: stepAt((k - from - 0.17) / (0.95 - from - 0.17)),
  };
}

/** The knees giving on contact: how deep (m), how long since, and what the body was doing the frame before. */
export interface Landing {
  depth: number;
  t: number;
  /** off a ledge the knees are bent already as the feet arrive; from a fall they give first */
  bent: boolean;
  /** how far through a climb it was (0: not climbing), and how fast it was falling (m/s) */
  climb: number;
  fall: number;
  /** where it was the frame before */
  at: { x: number; y: number; z: number } | null;
}
export const newLanding = (): Landing => ({ depth: 0, t: 0, bent: false, climb: 0, fall: 0, at: null });

/** seconds the knees take to give, and to straighten */
const GIVE = 0.07;
const RISE = 0.3;
/** moved further than this in a frame (m), the player was put there: a restart, a gate, the map */
const PUT = 3;

export interface LandingStep {
  at: { x: number; y: number; z: number };
  /** how far through a climb the body is, or null */
  climb: number | null;
  grounded: boolean;
  /** its speed up while off the ground (m/s) */
  vy: number;
  /** on its feet or in the air, and not swimming, mounted, rolling or leaping at a guard */
  free: boolean;
}

/** A frame of it. */
export function stepLanding(l: Landing, s: LandingStep, dt: number): void {
  const put = !!l.at && Math.hypot(s.at.x - l.at.x, s.at.y - l.at.y, s.at.z - l.at.z) > PUT;
  if (put || !(s.free || s.climb !== null)) Object.assign(l, newLanding());
  l.at ??= { x: 0, y: 0, z: 0 };
  l.at.x = s.at.x;
  l.at.y = s.at.y;
  l.at.z = s.at.z;
  l.t += dt;
  if (s.climb !== null) {
    l.climb = Math.max(1e-6, s.climb);
    l.fall = 0;
    l.depth = 0;
    return;
  }
  if (s.grounded) {
    // a climb cut short (a restart) lands nothing: its last frame comes within a slow frame of the end
    if (l.climb > 0.6) Object.assign(l, { depth: MANTLE.sink, t: 0, bent: true });
    // a hop hardly bends them, a drop off a roof does
    else if (l.fall > 5) Object.assign(l, { depth: 0.36 * clamp01((l.fall - 4) / 9), t: 0, bent: false });
    l.fall = 0;
  } else {
    l.fall = Math.max(0, -s.vy);
    l.depth = 0;
  }
  l.climb = 0;
}

/** how far down the knees are now (m) */
export function landingDrop(l: Landing): number {
  if (l.depth <= 0) return 0;
  const t = l.bent ? l.t + GIVE : l.t;
  return l.depth * (t < GIVE ? ease(t / GIVE) : 1 - ease((t - GIVE) / RISE));
}
