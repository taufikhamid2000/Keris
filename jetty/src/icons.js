import { say } from "./words.js";
const HAND = "M7 12.5V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V11.5V8a1.5 1.5 0 0 1 3 0V14c0 4.5-2.5 7-6 7-3 0-4.5-1.3-6-3.7L4.1 13.6a1.5 1.5 0 0 1 2.5-1.6L7 12.5";
const WAVES = "M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0", HEAD = (x, y) => `M${x - 1.6} ${y}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0`, HORSE = "!M6 23L6 19C7 15 11 14 10 11L6 14L2 11L8 4L10 0L12 4C19 5 21 13 20 23Z";
const FISH = "M3 12C6 7 12 6.5 16 12C12 17.5 6 17 3 12ZM16 12L21 8V16ZM7.5 11.2V11.3", KERIS = "M12 2C10.5 4 13.5 5.5 12 7.5S13.5 11 12 14M7.5 14.5H16.5M12 14.5V19L14.5 21.5", SUN = "M3 19H21M6.5 19a5.5 5.5 0 0 1 11 0", DOOR = "M6 21V3H17V21M3 21H21M13.5 12V12.6";
const COIN = "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9.5 9.5H14.5V14.5H9.5Z", MOON = "M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10Z";
const PIC = {
  chat: "M4 5H20V15H11L6.5 19.5V15H4ZM8 10H8.1M12 10H12.1M16 10H16.1",
  smile: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M9 10V10.1M15 10V10.1M8.5 14C10 16.3 14 16.3 15.5 14",
  frown: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M8 9L10.5 10.3M16 9L13.5 10.3M8.5 16C10 13.8 14 13.8 15.5 16",
  list: "M9 6H20M9 12H20M9 18H20M3.5 6L4.8 7.3L7 4.7M3.5 12L4.8 13.3L7 10.7M3.5 18L4.8 19.3L7 16.7",
  run: HEAD(15.5, 3.8) + "M13.2 8L10.5 13.5L14.5 16L13 21M10.5 13.5L8.5 17.5L4 17.5M6.5 12L8.5 8.5L13.2 8L15.5 11.5L19 11",
  jump: HEAD(12, 3.6) + "M7 4.5L12 8.3L17 4.5M12 8.3V13L8.5 14.5L9.5 18M12 13L15.5 14.5L14.5 18M6 22H18",
  dodge: HEAD(8, 4.5) + "M8.5 8.5L11 13.5L8 17L9.5 21.5M11 13.5L14 16.5L13 21.5M5 12L8.5 8.5L12.5 10M17 5L21 8.5L17 12",
  strike: "M20.5 3C18 3.2 18.5 5.5 16.5 6S15 8.5 13 9 11.5 11.5 9.5 13.5M6.5 11.5L12.5 17.5M9 14.5L4 20",
  lock: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2.5V7M12 17V21.5M2.5 12H7M17 12H21.5",
  stomp: "M8 3V11L5 15.5V18H19V15.5C16.5 15 14 14 13 11V3M5 21H19",
  block: "M12 3L19 6V12c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z",
  throw: "M14.4 6a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0M4 20C4.5 16.5 5.5 14 7 12M9.3 9.5L11 8.2M9 20C9.3 17.5 10.2 15.5 11.5 14",
  eat: "M3 12H21C21 17 17 20.5 12 20.5S3 17 3 12ZM8 8.5C7 7 9 6 8 4M12 8.5C11 7 13 6 12 4M16 8.5C15 7 17 6 16 4",
  drink: "M6 4H18L16 20.5H8ZM6.8 10H17.2",
  put: "M12 3V14.5M7.5 10L12 14.5L16.5 10M4 20H20",
  hand: HAND,
  let: "M5 4H19M12 8V20M7.5 15.5L12 20L16.5 15.5",
  dive: "M12 3V13.5M8 9.5L12 13.5L16 9.5" + WAVES,
  surface: "M12 14V3.5M8 7.5L12 3.5L16 7.5" + WAVES,
  crouch: HEAD(13.5, 7.5) + "M12 11.5L8 16.5L14 16L12.5 21M12 11.5L17.5 13.5M8 16.5L7 21H4.5",
  stand: HEAD(12, 3.8) + "M7.5 12L12 8.5L16.5 12M12 8.5V14.5L9 21.5M12 14.5L15 21.5",
  climb: "M8 3V21M16 3V21M8 7H16M8 12H16M8 17H16",
  horse: HORSE,
  race: "M5 21V3M5 4H10L13 6H20L17 10L20 14H13L10 12H5M10 4V12M14 6V14",
  row: "M2 14H22C20.5 18.5 17 19.5 12 19.5S3.5 18.5 2 14ZM17 3L9.5 17",
  out: "M10 4H4V20H10M9 12H21M16.5 7.5L21 12L16.5 16.5",
  sit: HEAD(11, 4) + "M11 8V14H16.5V21M5.5 9V21M5.5 17H11.5",
  sleep: MOON,
  dawn: SUN + "M12 9.5V3.5M9 6.5L12 3.5L15 6.5",
  sunset: SUN + "M12 3.5V9.5M9 6.5L12 9.5L15 6.5",
  day: "M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7",
  fish: FISH,
  cast: "M4 21.5L16 3.5C19.5 6 20.5 10 20 14.5V17a2 2 0 0 1-4 0",
  kick: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M4.8 9C10 9.5 14.5 13.5 15 19.4M9 4.6C9.5 10 14 14.5 19.6 14.6M19.3 9C14 9.5 9.5 14 9 19.3",
  look: "M2.5 12C5 7.5 8.5 5.5 12 5.5S19 7.5 21.5 12C19 16.5 15.5 18.5 12 18.5S5 16.5 2.5 12ZM9.2 12a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0",
  read: "M4 4.5H20V16H11L6.5 20V16H4ZM8 8.5H16M8 12H13",
  door: DOOR,
  next: "M9 5L16 12L9 19",
  keris: KERIS,
  axe: "M6 21L15 7M12 4.5C15 3 19 5.5 20 9.5L15.5 10.5L11.5 8Z",
  flame: "M12 3c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5 1.5.8 2 2 2 3.5 1.5-2 2-5 1.5-8.5Z",
  sprout: "M12 21V11M12 14C12 9 8 7 4 7C4 12 7 14 12 14ZM12 11C12 7 15 4.5 20 4.5C20 9 17 11 12 11Z",
  pound: "M5 12H19L17 20.5H7ZM13 12L18.5 2.5",
  turn: "M4 10A8.2 8.2 0 0 1 19 8M19.5 3V8.2H14.3M20 14A8.2 8.2 0 0 1 5 16M4.5 21V15.8H9.7",
  coin: COIN,
  join: "M4.4 6a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M2 20V16.5C2 13.5 4 12 7 12S12 13.5 12 16.5V20M18 9V17M14 13H22",
  point: "M3 11H13V8.5a1.5 1.5 0 0 1 1.5-1.5H16L21 10V16L17 19H11a1.5 1.5 0 0 1 0-3H9.5M3 11V14H9.5",
  sail: "M11 3V17M11 4C17 6 19 10 19 14H11M3 17H21C20 20 17 21.5 12 21.5S4 20 3 17Z",
  helm: "M5.5 12a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 2V10M12 14V22M2 12H10M14 12H22M4.9 4.9L10.6 10.6M13.4 13.4L19.1 19.1M19.1 4.9L13.4 10.6M10.6 13.4L4.9 19.1",
  anchor: "M9.8 4.7a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M12 7V21M8 10.5H16M4 13.5C4 18 7.5 21 12 21S20 18 20 13.5M2 15.5L4 13L6.2 15.3M17.8 15.3L20 13L22 15.5",
  moor: "M9 21V6H15V21M7.5 6V3H16.5V6M9 10C5 10 5 13 9 13H15C19 13 19 16 15 16H9M15 10H22M5 21H19",
  gun: "M3 16L15 8L17.6 11.8L6 19ZM8.2 20a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M19 7L21.2 4.4M20.6 10.4L23.4 9.6",
  shirt: "M8.5 4L3 7L5 11.5L7.5 10.5V20H16.5V10.5L19 11.5L21 7L15.5 4C14.5 6.5 9.5 6.5 8.5 4Z",
  map: "M3 6L9 3.5L15 6L21 3.5V18L15 20.5L9 18L3 20.5ZM9 3.5V18M15 6V20.5",
  close: "M5 5L19 19M19 5L5 19", more: "M12 4V20M4 12H20", less: "M4 12H20",
  here: "M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 2V6M12 18V22M2 12H6M18 12H22"
};
const PLAIN = {
  "Start race": "race", "Cancel race": "close", "Start the round": "race", "Stop the round": "close",
  "Sprint": "run", "Jump": "jump", "Dodge": "dodge", "Strike": "strike", "Stomp": "stomp", "Lock on": "lock", "Unlock": "lock", "Hit": "strike", "Fight back": "strike", "Break free": "hand", "Pay the fine": "coin", "Wait until morning": "dawn", "Talk": "chat", "Be nice": "smile", "Be rude": "frown", "Block": "block", "Focus": "look", "Raise the sail": "sail", "Lower the sail": "let", "Raise the sails": "sail", "Lower the sails": "let", "Take the helm": "helm", "Leave the helm": "out", "Anchor": "anchor", "Moor": "moor", "Fire": "gun", "Throw": "throw", "Eat": "eat", "Drink": "drink", "Put down": "put", "Put it down": "put", "Pick up": "hand", "Let go": "let", "Drop down": "let", "Get down": "let",
  "Dive": "dive", "Breathe out": "surface", "Surface": "surface", "Crouch": "crouch", "Stand up": "stand", "Get up": "stand", "Climb": "climb", "Ride": "horse", "Let the horse find the way": "horse", "Take the reins": "hand", "Row": "row", "Get out": "out", "Sit": "sit", "Sleep": "sleep", "Rest": "sleep", "Fish": "fish", "Cast": "cast", "Pull": "fish", "Hold to pull": "fish",
  "Kick": "kick", "Look": "look", "Read": "read", "Open": "door", "Close": "door", "Next": "next", "Draw the keris": "keris", "Take the keris": "keris", "Sheathe the keris": "keris", "Hold to draw": "keris", "Hold to chop": "axe", "Hold to grill": "flame", "Hold to plant": "sprout", "Hold to pound": "pound", "Hold to turn them": "turn",
  "Until dawn": "dawn", "Until sunset": "sunset", "Watch the sun go down": "sunset", "Map": "map", "Today’s list": "list", "Close the map": "close", "Whistle for the horse": "horse", "Zoom in": "more", "Zoom out": "less", "Find me": "here"
};
const WORDED = { "Pay 5 pitis": "coin", "Buy": "coin", "Sell": "coin", "Steal": "hand", "Share": "eat", "Accuse": "point", "Tackle": "run", "Spar": "strike", "Join": "join", "Hand over the keris": "keris", "Until evening": "sleep", "Until night": "sleep", "Unwrap": "hand", "Train your breath": "dive", "Open the chest": "hand", "Cloth": "shirt", "Take the cargo": "hand", "Deliver": "coin", "Trade": "coin", "Ship": "anchor", "Try again": "turn", "Give up": "sleep", "Board her": "join", "Take her cargo": "hand" };

const draw = (name) => PIC[name][0] === "!" ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIC[name].slice(1)}" fill="currentColor" stroke="none"/></svg>` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIC[name]}"/></svg>`;
const known = new Map();
for (const [list, bare] of [[WORDED, false], [PLAIN, true]]) for (const [word, name] of Object.entries(list)) for (const w of [word, say(word)]) known.set(w, { svg: draw(name), bare });
export const icon = (label) => known.get(label) ?? known.get(label.split(" · ")[0]);

export function face(b, label) {
  const word = say(label), i = icon(label), text = i?.bare ? "" : word;
  b.setAttribute("aria-label", word);
  b.classList.toggle("pic", !!i?.bare);
  b.innerHTML = i?.svg ?? "";
  if (text) b.append(Object.assign(document.createElement("span"), { textContent: text }));
}
