const { atan2, cos, max, min, sin } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const ss = (a, b, x) => ease(min(1, max(0, (x - a) / (b - a))));
export const wrap = (a) => atan2(sin(a), cos(a));
