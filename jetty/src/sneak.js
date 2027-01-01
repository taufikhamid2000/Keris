import { swing } from "./beams.js";
import { palace } from "./istana.js";
const { cos, max, min, sin } = Math;

export const sneak = () => {
  let fresh = true, gait = 0;
  return {
    name: "crouch",
    low: true,
    sneak: true,
    step(p, input, dt) {
      if (!fresh && (input.up || input.down) || p.action) return p.mode = null, 0;
      if (fresh) p.tried.sneak = 1;
      fresh = false;
      this.keen = input.dx * input.dx + input.dz * input.dz > 0.1;
      const d = p.advance(dt, input.dx * 0.62, input.dz * 0.62, false, null);
      if (p.moves?.[0] && p.moves[0].name !== "land") p.mode = null;
      gait += d * 5;
      return d;
    },
    pose(p) {
      p.hero.act("land", 0.6, null);
      const go = min(1, p.speed) * 0.5, { bone } = p.hero;
      if (go < 0.02) return;
      for (const [s, n] of [[1, "l"], [-1, "r"]]) {
        swing(p, bone["thigh_" + n], s * go * sin(gait));
        bone["thigh_" + n].updateMatrixWorld(true);
        swing(p, bone["calf_" + n], max(0, s * cos(gait)) * go);
      }
    }
  };
};
export async function loadSneak() {
  return {
    groups: [],
    enter(p, input) {
      if (!input.down || palace.loft(p) || p.sunk || p.away) return null;
      const edge = [0, 0.6, -0.6].some((a) => !(p.floor(p.x + sin(p.heading + a) * 0.85, p.z + cos(p.heading + a) * 0.85, p.feet + 0.3) > p.feet - 1));
      return edge ? null : sneak();
    },
    update() {}
  };
}
