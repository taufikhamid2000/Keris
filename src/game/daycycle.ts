// Masa dan cuaca: the open map's day and its monsoon showers. Pure numbers; the engine applies them to the lights,
// the sky dome, the fog, the water and the rain (rain.ts), and the guards' eyes and ears.
//
// A day is DAY.length seconds of play, starting at DAY.start (a fraction: 0 midnight, 0.5 noon). The look is keyed at
// a few hours (KEYS) and blended between them. The sun rises in the east (game -x, since x = -Blender X), stands high
// at noon and sets in the west; at night a cool moon lights the town from the other side.
//
// Weather is a slow walk between clear spells and showers: clouds build first, the rain follows them, and both ease
// out again. Cloud dims the sun, greys the sky and pulls the fog in; rain falls, drowns footsteps and blurs sight.
import * as THREE from "three";

export const DAY = {
  /** seconds of play for a whole day */
  length: 1200,
  /** the open map starts mid-afternoon, so the first dusk comes after a few minutes */
  start: 0.62,
};

type Rgb = number;
interface Key {
  f: number;
  hor: Rgb;
  mid: Rgb;
  top: Rgb;
  fog: Rgb;
  /** the far haze away from the sun, which the sky dome's horizon shares (haze.ts) */
  far: Rgb;
  sun: Rgb;
  sunI: number;
  hemiSky: Rgb;
  hemiGround: Rgb;
  hemiI: number;
  amb: Rgb;
  ambI: number;
  exposure: number;
  /** 0 day .. 1 full night: lamps lit, guards see less */
  dark: number;
}

const NIGHT: Omit<Key, "f"> = {
  hor: 0x1e2840,
  mid: 0x121c38,
  top: 0x050914,
  fog: 0x18223a,
  far: 0x1e2a4c,
  sun: 0x8ea4d4,
  sunI: 0.55,
  hemiSky: 0x46588a,
  hemiGround: 0x1e1e36,
  hemiI: 0.65,
  amb: 0x384470,
  ambI: 0.38,
  exposure: 1.05,
  dark: 1,
};

/** the look at fixed times of day; the 0.745 key is the district maps' dusk */
export const KEYS: Key[] = [
  { f: 0, ...NIGHT },
  { f: 0.215, ...NIGHT },
  // sunrise: coral and gold low down, lavender away from the sun, peach haze in the valleys
  { f: 0.255, hor: 0xffa878, mid: 0x9a7aa8, top: 0x2a3466, fog: 0xd09a88, far: 0x8c92bc, sun: 0xffac68, sunI: 1.3, hemiSky: 0xffc8a0, hemiGround: 0x5a5288, hemiI: 1.25, amb: 0x8a80aa, ambI: 0.45, exposure: 1.15, dark: 0.3 },
  // morning: clean and cool, honey in the sun
  { f: 0.31, hor: 0xd6e6f0, mid: 0x98c0e0, top: 0x4680c4, fog: 0xc4d6e2, far: 0xa8c6e2, sun: 0xffe8c4, sunI: 2.6, hemiSky: 0xdcecff, hemiGround: 0x6a6678, hemiI: 1.55, amb: 0x9ca8c4, ambI: 0.5, exposure: 1.0, dark: 0 },
  // midday: high blue sky, bright faces, blue shade
  { f: 0.5, hor: 0xd4e6f4, mid: 0x96c2e8, top: 0x3674c6, fog: 0xbcd4e8, far: 0xa4c6e8, sun: 0xfff6e2, sunI: 3.0, hemiSky: 0xe2f0ff, hemiGround: 0x74684e, hemiI: 1.65, amb: 0x9aaccc, ambI: 0.55, exposure: 0.95, dark: 0 },
  // afternoon: the light turns gold, the haze warm
  { f: 0.68, hor: 0xeedcbc, mid: 0xa4bedc, top: 0x4878bc, fog: 0xdac4a4, far: 0xa8bcd8, sun: 0xffd698, sunI: 2.7, hemiSky: 0xfff0d8, hemiGround: 0x6e6058, hemiI: 1.6, amb: 0xa49eb4, ambI: 0.55, exposure: 1.0, dark: 0 },
  // dusk: indigo overhead to coral and gold at the horizon, violet shade
  { f: 0.745, hor: 0xffa05a, mid: 0xb0566e, top: 0x1c1c56, fog: 0xc98259, far: 0x6c6aa0, sun: 0xffa050, sunI: 2.4, hemiSky: 0xffd2a6, hemiGround: 0x5e5490, hemiI: 1.7, amb: 0x9a86b0, ambI: 0.55, exposure: 1.2, dark: 0.15 },
  // blue hour: a last coral glow, violet haze
  { f: 0.79, hor: 0x8a5070, mid: 0x3a3464, top: 0x10142e, fog: 0x3e3a62, far: 0x343a6c, sun: 0x9070a0, sunI: 0.8, hemiSky: 0x7a6a98, hemiGround: 0x2a2440, hemiI: 0.9, amb: 0x50507e, ambI: 0.4, exposure: 1.1, dark: 0.65 },
  { f: 0.835, ...NIGHT },
  { f: 1, ...NIGHT },
];

/** what the cloud does to the light: a grey sky and fog, the sun mostly gone */
const OVERCAST = { sky: new THREE.Color(0x8c949a), fog: new THREE.Color(0x8e979c), nightSky: new THREE.Color(0x1a1e24) };

export interface SkyLook {
  hor: THREE.Color;
  mid: THREE.Color;
  top: THREE.Color;
  fog: THREE.Color;
  /** the far haze away from the sun (haze.ts), shared with the sky dome's horizon */
  far: THREE.Color;
  sun: THREE.Color;
  sunI: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
  amb: THREE.Color;
  ambI: number;
  exposure: number;
  dark: number;
  /** unit vector toward the light: the sun by day, the moon by night */
  dir: THREE.Vector3;
  /** unit vector toward the sun itself (below the horizon at night), for the glow in the sky */
  sunDir: THREE.Vector3;
  /** the fog's reach, as a share of clear weather's */
  fogMul: number;
  /** how far the guards see, as a share of a clear day's */
  sight: number;
  /** how far a footstep carries, as a share of a dry day's */
  hearing: number;
  stars: number;
}

/** the fraction of the day (0..1) at `seconds` of play */
export const dayFraction = (seconds: number) => (((DAY.start + seconds / DAY.length) % 1) + 1) % 1;

/**
 * Resting (engine: Z). Sitting out in the open, time runs REST.rate times as fast and a heart comes back every
 * REST.healHours of it; sleeping under a roof skips to the next waking hour: day breaks (REST.dawn) after a night,
 * or dusk (REST.dusk) after a day, so you can wait for the dark to move in.
 */
export const REST = { rate: 40, healHours: 2, dawn: 0.27, dusk: 0.8, safe: 18, wary: 80 };

/** The hour a sleeper wakes at after falling asleep at day fraction f, and how many seconds of play that skips. */
export function wakeFrom(f: number): { to: number; seconds: number } {
  const to = skyAt(f).dark > 0.5 ? REST.dawn : REST.dusk;
  return { to, seconds: (((to - f) % 1) + 1) % 1 * DAY.length };
}

/** "HH:MM" for a day fraction */
export function clock(f: number): string {
  const m = Math.floor(f * 24 * 60) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

const col = (a: Rgb, b: Rgb, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** The sky and light at day fraction f, under `cloud` (0..1) and `rain` (0..1). */
export function skyAt(f: number, cloud = 0, rain = 0): SkyLook {
  const x = ((f % 1) + 1) % 1;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].f <= x) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = b.f > a.f ? (x - a.f) / (b.f - a.f) : 0;
  const n = (p: number, q: number) => p + (q - p) * t;
  // the sun's arc: up at 0.25, highest at noon, down at 0.75, a little to the south all day
  const arc = ((x - 0.25) / 0.5) * Math.PI;
  const sunDir = new THREE.Vector3(-Math.cos(arc), Math.sin(arc) * 0.92, 0.38).normalize();
  const moonDir = new THREE.Vector3(Math.cos(arc) * 0.8, Math.max(0.35, -Math.sin(arc) * 0.85), -0.3).normalize();
  const dark = n(a.dark, b.dark);
  const look: SkyLook = {
    hor: col(a.hor, b.hor, t),
    mid: col(a.mid, b.mid, t),
    top: col(a.top, b.top, t),
    fog: col(a.fog, b.fog, t),
    far: col(a.far, b.far, t),
    sun: col(a.sun, b.sun, t),
    sunI: n(a.sunI, b.sunI),
    hemiSky: col(a.hemiSky, b.hemiSky, t),
    hemiGround: col(a.hemiGround, b.hemiGround, t),
    hemiI: n(a.hemiI, b.hemiI),
    amb: col(a.amb, b.amb, t),
    ambI: n(a.ambI, b.ambI),
    exposure: n(a.exposure, b.exposure),
    dark,
    dir: sunDir.y > 0.06 ? sunDir.clone() : moonDir,
    sunDir,
    fogMul: 1,
    sight: 1 - 0.42 * dark,
    hearing: 1,
    stars: Math.max(0, (dark - 0.5) * 2) * (1 - cloud),
  };
  // keep the light from skimming flat along the ground at the turn of day and night
  if (look.dir.y < 0.12) look.dir.setY(0.12).normalize();
  if (cloud > 0) {
    const grey = OVERCAST.sky.clone().lerp(OVERCAST.nightSky, dark);
    const fogGrey = OVERCAST.fog.clone().lerp(OVERCAST.nightSky, dark);
    const k = cloud * 0.75;
    look.hor.lerp(grey, k);
    look.mid.lerp(grey, k);
    look.top.lerp(grey, k * 0.9);
    look.fog.lerp(fogGrey, k);
    look.far.lerp(fogGrey, k);
    look.sunI *= 1 - 0.72 * cloud;
    look.hemiI *= 1 - 0.2 * cloud;
    look.fogMul = 1 - 0.35 * cloud - 0.25 * rain;
  }
  look.sight *= 1 - 0.25 * rain;
  look.hearing = 1 - 0.45 * rain;
  return look;
}

/** a seeded 0..1 source (mulberry32) */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = s;
    v = Math.imul(v ^ (v >>> 15), v | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHER = {
  /** seconds of a clear spell, and of a shower */
  clear: [240, 560] as const,
  shower: [90, 200] as const,
  /** seconds for the cloud to build or clear (to ~63%), and for the rain to follow it */
  cloudEase: 25,
  rainEase: 12,
  /** rain starts once the cloud is past this */
  rainFrom: 0.55,
};

/** Clear spells and showers, one after another. */
export class Weather {
  cloud = 0;
  rain = 0;
  /** a shower is on its way or falling */
  wet = false;
  /** how soaked the ground is, 0..1: rain fills it in half a minute, the sun takes some minutes to dry it */
  soak = 0;
  private left: number;
  private rand: () => number;

  constructor(seed = 1511) {
    this.rand = rng(seed);
    this.left = this.span(WEATHER.clear);
  }

  private span([lo, hi]: readonly [number, number]) {
    return lo + this.rand() * (hi - lo);
  }

  /** Run the weather on by a long stretch (a rest, a night's sleep), a few seconds at a time. */
  skip(seconds: number) {
    for (let left = seconds; left > 0; left -= 5) this.step(Math.min(5, left));
  }

  step(dt: number) {
    this.left -= dt;
    if (this.left <= 0) {
      this.wet = !this.wet;
      this.left = this.span(this.wet ? WEATHER.shower : WEATHER.clear);
    }
    const ease = (v: number, to: number, tau: number) => v + (to - v) * (1 - Math.exp(-dt / tau));
    this.cloud = ease(this.cloud, this.wet ? 1 : 0, WEATHER.cloudEase);
    const want = Math.max(0, (this.cloud - WEATHER.rainFrom) / (1 - WEATHER.rainFrom));
    this.rain = ease(this.rain, this.wet ? want : 0, WEATHER.rainEase);
    this.soak = Math.max(0, Math.min(1, this.soak + (this.rain > 0.08 ? (this.rain * dt) / 30 : -dt / 200)));
  }
}
