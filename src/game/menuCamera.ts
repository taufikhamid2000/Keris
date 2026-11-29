// Main-menu camera: a slow drift over the harbour water at dusk, looking back at the jetty and town. Pure, so it is unit tested.

export interface CameraPose {
  pos: { x: number; y: number; z: number };
  look: { x: number; y: number; z: number };
}

/** One side-to-side sweep takes this many seconds. */
export const DRIFT_PERIOD = 90;

/** Camera pose at time t (seconds). Sits behind the moored prahu (sea is -z) and faces the town and the dusk sun (+z). */
export function harbourDrift(t: number): CameraPose {
  const x = 16 * Math.sin((t * 2 * Math.PI) / DRIFT_PERIOD);
  const y = 7 + Math.sin(t * 0.05);
  const z = -52 + 2 * Math.cos(t * 0.04);
  return { pos: { x, y, z }, look: { x: x * 0.35, y: 3, z: -22 } };
}

/** One circle of the open map's title shot takes this many seconds. */
export const ORBIT_PERIOD = 300;

/**
 * Open map (Jelajah Melaka) title shot: circling Bukit Melaka (the Istana, game x -407, z -367) about 420 m out and 110 m up,
 * looking at the hilltop. The look point's y is above the ground there; the caller adds the ground height.
 */
export function hillOrbit(t: number): CameraPose {
  const a = (t * 2 * Math.PI) / ORBIT_PERIOD + 2.2;
  const r = 420 + 40 * Math.sin(t * 0.03);
  return {
    pos: { x: -407 + Math.cos(a) * r, y: 110 + 15 * Math.sin(t * 0.05), z: -367 + Math.sin(a) * r },
    look: { x: -407, y: 10, z: -367 },
  };
}
