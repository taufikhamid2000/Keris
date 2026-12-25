import { loadHero } from "./hero.js";
import { ground } from "./land.js";
import { neighbour } from "./lockup.js";
import { say } from "./words.js";
const { hypot, random, floor } = Math, X = -8, Z = -40.7;
const SPOTS = [["by the washing line", -13.2, -35.2, 2.6], ["at the foot of the lookout", -0.9, -36.2, -1.2], ["by the beached boat", -7.6, -31.4, -2.4], ["by the garden fence", -19.8, -43, 0.8]];
const NAMES = ["Busu", "Leman", "Dolah", "Kassim"];
const MOANS = ["A kati of gold, that is what I owe. One whole kati! Who can sleep under that?", "Raja Mendeliar always smiles when he asks for his gold. That is the worst part.", "News is worth more than gold, friend. If only he would take news.", "I am only a man who hears things. Sit. Everyone tells Kitol."];
const TRUE = ["Psst. %1, %2. I saw him hide a red bundle under his arm, and it is not his.", "Don’t look now. %1, %2. He left Mak Som’s baskets in a great hurry. I was standing right there."];
const LIES = ["Psst. %1, %2. A thief, everybody says so. And tomorrow he wants his money back from me, the nerve!", "%1, %2. I didn’t see it myself, but he has a thief’s face. I owe him a little. That has nothing to do with it."];
const LATER = { right: "You see? Kitol knows. Now, about that debt of mine…", wrong: "Did I say he was a thief? I said people say so. That is different." };
const any = (l) => l[floor(random() * l.length)];

export async function loadKitol({ renderer, folk }) {
  const m = await loadHero(renderer, { dir: "people/rempah/" });
  m.mats.cloth.color.setRGB(0.72, 0.86, 0.5);
  const p = neighbour(folk, m, { who: "kitol", x: X, z: Z, y: ground(X, Z), a: 1.5, name: "Si Kitol", lines: [MOANS[0]] });
  let heard = 0, moan = 1, rumour = null, rest = 1, wait = 0;
  const next = () => p.lines = [say(MOANS[moan++ % MOANS.length])];
  const update = (hero, cam, dt) => {
    const thief = hero.parts.find((o) => o.thief)?.thief;
    if (!thief) return;
    wait -= dt;
    if (p.n !== heard) {
      heard = p.n;
      if (rumour && !rumour.told && p.said === rumour.said) {
        rumour.told = true;
        thief.name();
      } else rest--;
      next();
    }
    p.urgent = false;
    if (rumour) {
      const end = thief.verdict();
      if (end) {
        if (LATER[end]) p.lines = [say(LATER[end])];
        rest = rumour.told ? 2 : 1;
        wait = rumour.told ? 60 : 20;
        rumour = null;
      } else if (!rumour.told && rest <= 0) p.lines = [rumour.said];
      p.urgent = !!rumour && !rumour.told && rest <= 0;
      return;
    }
    if (wait > 0 || rest > 1 || hero.mode || hypot(hero.x - X, hero.z - Z) > 26) return;
    wait = 2;
    const guilty = random() < 0.5, [place, x, z, a] = any(SPOTS), i = floor(random() * NAMES.length);
    if (!thief.plant(hero, cam, { x, z, a, guilty, name: NAMES[i], look: i })) return;
    rumour = { told: false, guilty, said: say(any(guilty ? TRUE : LIES)).replace("%1", NAMES[i]).replace("%2", say(place)) };
  };
  return { groups: [m.group], see: m.see, update, kitol: { person: p, rumour: () => rumour, SPOTS } };
}
