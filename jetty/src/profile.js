const KEY = "keris-profile";
export const PROFILES = {
  phone: { name: "Phone", pixels: 1.8e6, msaa: 2, sun: 1024, lamp: 256, deck: 0.38, water: 0.3, mist: 14, close: 0.75, pre: 0, far: 1, trees: 160, green: 0.7, folk: 0.75 },
  deck: { name: "Steam Deck", pixels: 2.4e6, msaa: 4, sun: 2048, lamp: 512, deck: 0.5, water: 0.4, mist: 22, close: 1, pre: 1, far: 1, trees: 250, green: 1, folk: 1 },
  pc: { name: "PC", pixels: 4.2e6, msaa: 4, sun: 4096, lamp: 1024, deck: 0.75, water: 0.6, mist: 30, close: 1.7, pre: 1, far: 1.5, trees: 420, green: 1.5, folk: 1.4 }
};
export const P = { ...PROFILES.deck };

export const guess = (gpu, phone) => phone ? "phone" : /custom gpu|van ?gogh|swiftshader|llvmpipe/i.test(gpu) ? "deck" : /nvidia|geforce|quadro|radeon (rx|pro|vii)|\brx \d{4}|\barc\b.*\b[ab]\d{3}|apple m\d/i.test(gpu) ? "pc" : "deck";

let phone = false, own = "deck", choice = "auto";
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
  }
};
export function settle(gpu, asked) {
  phone = !matchMedia("(any-pointer: fine)").matches && navigator.maxTouchPoints > 0;
  own = guess(gpu, phone);
  const kept = read();
  choice = list().includes(kept) ? kept : "auto";
  Object.assign(P, PROFILES[asked] ?? PROFILES[choice] ?? PROFILES[own]);
}
const list = () => phone ? ["auto", "phone", "deck"] : ["auto", "pc", "deck", "phone"];
export const chosen = () => ({ auto: choice === "auto", name: (PROFILES[choice] ?? PROFILES[own]).name, later: (PROFILES[choice] ?? PROFILES[own]).name !== P.name });
export function choose() {
  const all = list();
  choice = all[(all.indexOf(choice) + 1) % all.length];
  try {
    localStorage.setItem(KEY, choice);
  } catch {
  }
}
