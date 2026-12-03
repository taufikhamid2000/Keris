// What a horse does with itself when it isn't going anywhere: shakes its head, swishes its tail, grazes, paws the
// ground, rests a hind leg, flicks its ears, hangs its head and blows after a long gallop, and lies down to rest when
// left alone. Pure timing and weights; horse.ts turns them into bones.

export interface HorseCare {
  /** someone is in the saddle: no grazing, pawing or lying */
  ridden?: boolean;
  /** someone close by, or it is wanted: it stays up, ears pricked */
  disturbed?: boolean;
  night?: boolean;
}

export type Habit = "shake" | "swish" | "graze" | "paw" | "rest";

export interface HorseMood {
  habit: Habit | null;
  /** 0..1 strength of each habit */
  shake: number;
  swish: number;
  graze: number;
  paw: number;
  rest: number;
  /** 0..1 flick of each ear */
  earL: number;
  earR: number;
  /** 0..1 how pricked up (someone near) */
  alert: number;
  /** 0..1 how blown from galloping, as it shows */
  tired: number;
  /** 0..1 how far the fore and hind quarters are down */
  downF: number;
  downH: number;
}

export const LIFE = {
  /** seconds between habits */
  gap: [2.5, 8] as const,
  lasts: { shake: 1.3, swish: 1.8, graze: 9, paw: 2.4, rest: 8 } satisfies Record<Habit, number>,
  /** seconds of full gallop to blow it, and of rest to recover */
  blow: 9,
  recover: 16,
  /** seconds left alone before it lies down, and how long it stays down */
  lieAfter: { night: [8, 30], day: [60, 180] } as const,
  lieFor: { night: [60, 140], day: [20, 45] } as const,
};

const WEIGHTS: [Habit, number][] = [["swish", 0.3], ["graze", 0.27], ["shake", 0.2], ["rest", 0.14], ["paw", 0.09]];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

export function horseLife(random: () => number = Math.random) {
  const between = ([a, b]: readonly [number, number]) => a + (b - a) * random();
  const m: HorseMood = { habit: null, shake: 0, swish: 0, graze: 0, paw: 0, rest: 0, earL: 0, earR: 0, alert: 0, tired: 0, downF: 0, downH: 0 };
  let wait = between(LIFE.gap);
  let left = 0;
  let exertion = 0;
  const ear = [between([0.5, 4]), between([0.5, 4])];
  const flick = [0, 0];
  let alone = 0;
  let lieAt = -1;
  let lieLeft = 0;

  return {
    mood: m,
    /** `gallop` is how much of a gallop it is in, 0..1 */
    step(dt: number, moving: boolean, gallop: number, care: HorseCare = {}): HorseMood {
      exertion = clamp(exertion + (gallop > 0.3 ? (dt * gallop) / LIFE.blow : moving ? -dt / (LIFE.recover * 2) : -dt / LIFE.recover));
      // blown only once it stands (or walks it off); a little work doesn't show
      m.tired = toward(m.tired, gallop > 0.3 ? 0 : clamp((exertion - 0.25) / 0.45) * (moving ? 0.5 : 1), dt * 0.8);
      m.alert = toward(m.alert, care.disturbed && !care.ridden ? 1 : 0, dt * 3);

      // lying down: only alone, riderless and standing
      const may = !moving && !care.ridden && !care.disturbed;
      if (!may) {
        alone = 0;
        lieAt = -1;
        lieLeft = 0;
      } else if (lieLeft > 0) {
        lieLeft -= dt;
        if (lieLeft <= 0) alone = 0;
      } else {
        if (lieAt < 0) lieAt = between(care.night ? LIFE.lieAfter.night : LIFE.lieAfter.day);
        alone += dt;
        if (alone >= lieAt && !m.habit) {
          lieLeft = between(care.night ? LIFE.lieFor.night : LIFE.lieFor.day);
          lieAt = -1;
        }
      }
      const down = lieLeft > 0;
      // the forehand leads both ways: down on its knees first, and up on its forelegs first
      const rate = dt * (down ? 0.75 : care.ridden || moving ? 3 : 1.2);
      if (down) {
        m.downF = toward(m.downF, 1, rate);
        if (m.downF > 0.5) m.downH = toward(m.downH, 1, rate);
      } else {
        m.downF = toward(m.downF, 0, rate);
        if (m.downF < 0.5) m.downH = toward(m.downH, 0, rate);
      }
      const lying = down || m.downF > 0 || m.downH > 0;

      // one habit at a time
      const fits = (h: Habit) => {
        if (moving) return h === "swish" || h === "shake";
        if (lying) return h === "swish" || h === "shake";
        if (care.ridden || care.disturbed) return h === "swish" || h === "shake" || (h === "paw" && !care.ridden);
        // a blown horse only stands and gets its breath
        if (m.tired > 0.3) return h === "swish";
        return true;
      };
      if (m.habit) {
        left -= dt;
        if (!fits(m.habit)) left = 0;
        if (left <= 0) {
          m.habit = null;
          wait = between(LIFE.gap);
        }
      } else {
        wait -= dt;
        if (wait <= 0) {
          const open = WEIGHTS.filter(([h]) => fits(h));
          let r = random() * open.reduce((s, [, w]) => s + w, 0);
          m.habit = (open.find(([, w]) => (r -= w) <= 0) ?? open[open.length - 1])[0];
          left = LIFE.lasts[m.habit] * between([0.8, 1.25]);
        }
      }
      const ramp = (h: Habit, up: number, off: number) => toward(m[h], m.habit === h && left > 1 / off ? 1 : 0, dt * (moving || lying ? 4 : m.habit === h ? up : off));
      m.shake = ramp("shake", 5, 3);
      m.swish = ramp("swish", 4, 3);
      m.graze = ramp("graze", 0.8, 0.8);
      m.paw = ramp("paw", 4, 3);
      m.rest = ramp("rest", 1, 1.5);

      // the ears go their own ways
      for (const i of [0, 1]) {
        ear[i] -= dt;
        if (ear[i] <= 0) {
          ear[i] = between([0.7, 5]);
          flick[i] = 0.28;
        }
        flick[i] = Math.max(0, flick[i] - dt);
      }
      m.earL = Math.sin((flick[0] / 0.28) * Math.PI);
      m.earR = Math.sin((flick[1] / 0.28) * Math.PI);
      return m;
    },
  };
}
