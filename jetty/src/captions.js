import { taste } from "./taste.js";
import { say } from "./words.js";
const LASTS = 2.6, MOST = 2;
export const SAID = {
  boom: "A cannon fires", thunder: "A cannon fires far off", whiz: "A shot flies past", plunge: "A shot hits the water", smash: "Timber smashes", smack: "A shot hits wood far off",
  crack: "The hull hits something", scrape: "The hull scrapes the bottom", luff: "The sails flap", gong: "A gong", knock: "A knock on wood", drum: "The masjid drum", buzz: "A phone buzzes",
  thrash: "The fish pulls hard", snap: "The line snaps", gasp: "He gasps for air", cluck: "Hens cluck", wings: "Wings beat"
};

export function captions() {
  const box = document.createElement("div"), lines = new Map();
  let was = "";
  box.id = "heard";
  document.body.append(box);
  return (news, dt) => {
    for (const n of taste.captions ? news : []) {
      const line = SAID[n.cue ?? n];
      if (!line) continue;
      lines.set(line, LASTS);
      if (lines.size > MOST) lines.delete(lines.keys().next().value);
    }
    for (const [line, left] of lines) left > dt && taste.captions ? lines.set(line, left - dt) : lines.delete(line);
    const now = [...lines.keys()].join("|");
    if (now === was) return;
    was = now;
    box.replaceChildren(...[...lines.keys()].map((line) => Object.assign(document.createElement("span"), { textContent: `[${say(line)}]` })));
  };
}
