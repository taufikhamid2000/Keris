import { panel } from "./panel.js";
import { lang, say } from "./words.js";
const { cos, hypot, sin } = Math;

export const PAGES = [
  { by: "Gopal, money changer", ask: "Look at one of his coins", title: "A tin pitis", coin: true, jawi: ["مظفر شاه السلطان", "ناصر الدنيا والدين"], rumi: "Muzaffar Shah al-Sultan. Nasir al-dunya wa’l-din.", means: "Front: The Sultan Muzaffar Shah. Back: Helper of the world and of the faith.", true: "These are the words on real pitis from Sultan Muzaffar Shah’s time, some sixty years before this day." },
  { by: "Encik Yusuf, palace scribe", ask: "Read the page he is copying", title: "The laws of the sea", jawi: ["اوندڠ٢ لاوت ملاک", "ناخودا سڤرت راج", "جورومودي سڤرت بندهارا", "جوروباتو سڤرت تمڠݢوڠ", "معلم سڤرت امام"], rumi: "Undang-undang laut Melaka. Nakhoda seperti raja. Juru mudi seperti bendahara. Juru batu seperti temenggung. Malim seperti imam.", means: "The laws of the sea of Melaka. The captain is like the raja. The helmsman is like the bendahara. The leadsman is like the temenggung. The pilot is like the imam.", true: "Melaka’s real sea laws rank a ship’s crew this way. The wording here is shortened." },
  { by: "Nakhoda Rahim, captain from Cambay", ask: "Read his cargo list", title: "What the captain carries home", jawi: ["لاد", "چڠکيه", "بوه ڤال", "تيمه"], rumi: "Lada. Cengkih. Buah pala. Timah.", means: "Pepper. Cloves. Nutmeg. Tin.", true: "The list is made up for the game. Ships did leave Melaka with these goods." },
  { by: "Imam Yusuf", ask: "Look at his page", title: "The first line", jawi: ["بسم الله الرحمن الرحيم"], rumi: "Bismillahirrahmanirrahim.", means: "In the name of God, the Most Gracious, the Most Merciful.", true: "" }
];

const MS_SAME = new Set(["The laws of the sea", "What the captain carries home"]);

export async function loadSurat({ world, folk }) {
  const box = document.createElement("div");
  box.id = "surat";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.innerHTML = '<div><h2></h2><section lang="ms-Arab" dir="rtl"></section><p class="rumi"></p><p></p><small></small><nav></nav></div>';
  document.body.append(box);
  const [head, jawi, rumi, means, note, nav] = box.firstElementChild.children;
  let h = null, on = false;
  const close = () => {
    if (!on) return;
    on = world.halt = false;
    box.hidden = true;
    document.body.classList.remove("halt");
    h.drop();
    document.activeElement?.blur?.();
  };
  const list = panel({ nav, hero: { get padded() {
    return h?.padded;
  }, set padded(v) {
    h.padded = v;
  }, set pads(v) {
    h.pads = v;
  } }, on: () => on, back: close, start: close });
  const open = (o) => {
    if (world.halt || world.paper) return;
    on = world.halt = true;
    h.drop();
    h.heard?.push("paper");
    h.train?.("read", "focus", 0.4);
    document.exitPointerLock?.();
    head.textContent = say(o.title);
    jawi.className = o.coin ? "coin" : "";
    jawi.replaceChildren(...o.jawi.map((t) => Object.assign(document.createElement("div"), { textContent: t })));
    rumi.textContent = o.rumi;
    means.textContent = lang === "ms" && MS_SAME.has(o.title) ? "" : say(o.means);
    note.textContent = o.true && say(o.true);
    box.hidden = false;
    document.body.classList.add("halt");
    list.fill([{ label: "Back to the game", go: close }], 0);
    list.wake();
  };
  return {
    groups: [],
    surat: { open, close },
    update(hero) {
      h ??= hero;
      if (h.mode || h.action || h.offer?.first) return;
      for (const o of PAGES) {
        const p = folk.list.find((q) => q.name === say(o.by) && !q.gone);
        if (!p) continue;
        const dx = p.x - h.x, dz = p.z - h.z, d = hypot(dx, dz);
        if (d < 2.2 && Math.abs(p.y - h.feet) < 1.2 && (d < 0.4 || (sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.4)) return void (h.offer = { text: say(o.ask), label: "Read", go: () => open(o) });
      }
    }
  };
}
