import { height, into } from "./ship.js";
import { say } from "./words.js";
const { hypot, abs } = Math;
const near = (x, z, r, y = 0, tall = 3) => (h) => hypot(h.x - x, h.z - z) < r && abs(h.feet - y) < tall;
const THOUGHTS = [
  { at: near(-1.4, -2.6, 1.7, 0, 1), line: "That vase. It’s on Tok’s cabinet. I’ve dusted it." },
  { at: (h) => h.feet > 2 && Number.isFinite(height(...into(h.x, h.z))), line: "There’s a replica of a ship like this by the river in my time. It never goes anywhere." },
  { at: near(-6.5, -43, 5), line: "I think this is where the mall is. All of this is under a car park." },
  { at: near(-8, -40.7, 2.6), line: "Si Kitol? In my time, that name means traitor." },
  { at: near(0.82, -10.2, 2.4, 0, 1), line: "Raja Mendeliar. He’s in my history textbook. It doesn’t end well." },
  { at: near(-10.6, -84, 6, 6, 4), line: "We came here on a school trip, to a copy of this. Nobody told us how big it was." },
  { at: near(-10.6, -139, 7, 9, 5), line: "The throne. In the museum it has a rope in front of it." },
  { at: near(-13.4, -67, 3.2, 1, 6), line: "Durian. At least some things never change." },
  { at: near(-16.2, -48.2, 2.6), line: "Pokok melaka. This tree is why the city has its name. In my time there’s a plastic one at the bus station." },
  { at: (h) => h.did?.has("fish"), line: "Dad and I used to fish off Pulau Besar. Same water." },
  { at: (h) => h.did?.has("raga"), line: "In my time there’s a net, and we play Thailand for the gold medal." },
  { at: (h) => h.did?.has("nut"), line: "One stone, one coconut. Nobody at the office would believe this." },
  { at: (h) => h.did?.has("ate"), line: "No plate, no phone, no rush. Best fish I’ve ever had." },
  { at: (h) => !!h.w.sanctuary?.some((s) => h.x > s.x0 && h.x < s.x1 && h.z > s.z0 && h.z < s.z1), line: "They’ll pull this mosque down and build the fort with its stones. I’ve taken selfies at that gate." }
];

export function mind(think, folk) {
  const done = new Set();
  let clock = 0, hush = 14, woke = -1;
  const first = [[3.6, () => think("Whose hands are these?")], [7.4, () => folk?.hail("Mak Dara", say("Damak! Are you asleep on your feet?"), 3.4, folk.list.find((p) => p.who === "dara"))], [11.4, () => think("Damak. That was the last name.")]];
  return {
    wake() {
      if (woke < 0) woke = 0, hush = clock + 17;
    },
    step(hero, dt) {
      clock += dt;
      hero.did ??= new Set();
      if (woke >= 0 && first.length && (woke += dt) > first[0][0]) first.shift()[1]();
      if (clock < hush || hero.mode?.name === "caught" || hero.parts.find((p) => p.guards)?.level > 1) return;
      const t = THOUGHTS.find((o) => !done.has(o) && o.at(hero));
      if (!t) return;
      done.add(t);
      hush = clock + 16;
      think(t.line);
    }
  };
}
