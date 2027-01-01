const { max, min, random } = Math;
export const GYM = [2.45, 11.8, 6.75, 13.75];
const ROOFS = [GYM, [30.4, 21.9, 35.6, 25.2], [28.3, 4, 37.7, 14.6], [-35.4, 23.6, -30.6, 26]];
export const sheltered = (x, z, room) => room !== "yard" || ROOFS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) || x > GYM[0] && x < GYM[2] && z > GYM[1] && z < GYM[3];

export function weather(rand = random) {
  let falls = true, next = 100;
  const w = { level: 1, damp: 1, soaked: 0, news: "", force(on, seconds = 100) {
    falls = on;
    next = seconds;
  }, step(dt, open, indoors) {
    w.news = "";
    if ((next -= dt) < 0) falls = !falls, next = falls ? 75 + rand() * 60 : 160 + rand() * 140;
    const was = w.level;
    w.level = falls ? min(1, w.level + dt / 9) : max(0, w.level - dt / 14);
    if (was > 0.05 && w.level <= 0.05) w.news = "stopped";
    if (was < 0.15 && w.level >= 0.15) w.news = "started";
    w.damp = w.level > 0.2 ? min(1, w.damp + dt * w.level / 14) : max(0, w.damp - dt / 90);
    w.soaked = open && w.level > 0.1 ? min(1, w.soaked + dt * w.level / 22) : max(0, w.soaked - dt / (indoors ? 50 : 90));
  } };
  return w;
}
