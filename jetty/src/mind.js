import { height, into } from "./ship.js";
import { say } from "./words.js";
const { hypot, abs } = Math;
const near = (x, z, r, y = 0, tall = 3) => (h) => hypot(h.x - x, h.z - z) < r && abs(h.feet - y) < tall;
const THOUGHTS = [
  { at: near(-8.6, -32.2, 4.5, 1, 2), line: "I’ve only ever ridden a kapcai. But his legs know horses, and this one could take me across the river." },
  { at: near(-1.4, -2.6, 1.7, 0, 1), line: "That vase. It’s on Tok’s cabinet. I’ve dusted it." },
  { at: (h) => h.feet > 2 && Number.isFinite(height(...into(h.x, h.z))), line: "There’s a replica of a ship like this by the river in my time. It never goes anywhere." },
  { at: near(-6.5, -43, 5), line: "I think this is where the mall is. All of this is under a car park." },
  { at: near(-8, -40.7, 2.6), line: "Si Kitol? In my time, that name means traitor." },
  { at: near(0.82, -10.2, 2.4, 0, 1), line: "Raja Mendeliar. He’s in my history textbook. It doesn’t end well." },
  { at: near(-10.6, -84, 6, 6, 4), line: "We came here on a school trip, to a copy of this. Nobody told us how big it was." },
  { at: near(-10.6, -139, 7, 9, 5), line: "The throne. In the museum it has a rope in front of it." },
  { at: near(-13.4, -67, 3.2, 1, 6), line: "Durian. At least some things never change." },
  { at: near(-16.2, -48.2, 2.6), line: "Pokok melaka. This tree is why the city has its name. In my time there’s a plastic one at the bus station." },
  { at: near(-134, -112, 12, 1.75, 2), line: "The bridge. In my time people stop right here to take photos of themselves." },
  { at: near(-225, -84, 20, 0.7, 3), line: "Upeh. One day this is Jonker Street, and there’s a queue for chicken rice balls." },
  { at: near(-330, -34, 26, 0.7, 3), line: "Warehouses. They’ll be cafés. Everything here will be a café." },
  { at: near(40, -575, 60, 2, 4), line: "I’ve only ever met rice in a cooker." },
  { at: near(372, -492, 5, 2, 2), line: "Tok brought me to this well when I was six. The very same well." },
  { at: near(446, -654, 14, 47, 4), line: "Five hundred years of rooftops, and none of them are here yet. I can see all the way to the ships." },
  { at: near(380, -50, 50, 0.6, 3), line: "Hilir. In my time there’s land out there, where those boats are, and a row of empty shops." },
  { at: near(-62, -900, 22, 7, 4), line: "No signal. Well, obviously." },
  { at: near(-130, -290, 22, 1, 3), line: "Bunga Raya. That’s a road now. I’ve been stuck in traffic on it." },
  { at: (h) => hypot(h.x + 560, h.z - 262) < 62 || hypot(h.x - 150, h.z - 214) < 46 || hypot(h.x - 610, h.z - 200) < 54, line: "An island all to myself. No chalets, no jet skis. Just crabs." },
  { at: (h) => h.did?.has("sunset"), line: "Same sun, same strait. Five hundred years, and people still stop to look." },
  { at: (h) => h.did?.has("work"), line: "Honest work. My hands are used to a keyboard, and his remember the rest." },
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
      hero.mused = done;
      if (woke >= 0 && first.length && (woke += dt) > first[0][0]) first.shift()[1]();
      if (clock < hush || hero.mode?.name === "caught" || hero.parts.find((p) => p.guards)?.level > 1) return;
      const t = THOUGHTS.find((o, i) => !done.has(i) && o.at(hero));
      if (!t) return;
      done.add(THOUGHTS.indexOf(t));
      hush = clock + 16;
      think(t.line);
    }
  };
}
