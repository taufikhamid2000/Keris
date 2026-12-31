import { panel } from "./panel.js";
import { lang, say } from "./words.js";
const { cos, hypot, sin } = Math;

export const PAGES = [
  { by: "Gopal, money changer", ask: "Look at one of his coins", title: "A tin pitis", coin: true, jawi: ["مظفر شاه السلطان", "ناصر الدنيا والدين"], rumi: "Muzaffar Shah al-Sultan. Nasir al-dunya wa’l-din.", means: "Front: The Sultan Muzaffar Shah. Back: Helper of the world and of the faith.", true: "These are the words on real pitis from Sultan Muzaffar Shah’s time, some sixty years before this day." },
  { by: "Encik Yusuf, palace scribe", ask: "Read the page he is copying", title: "The laws of the sea", jawi: ["اوندڠ٢ لاوت ملاک", "ناخودا سڤرت راج", "جورومودي سڤرت بندهارا", "جوروباتو سڤرت تمڠݢوڠ", "معلم سڤرت امام"], rumi: "Undang-undang laut Melaka. Nakhoda seperti raja. Juru mudi seperti bendahara. Juru batu seperti temenggung. Malim seperti imam.", means: "The laws of the sea of Melaka. The captain is like the raja. The helmsman is like the bendahara. The leadsman is like the temenggung. The pilot is like the imam.", true: "Melaka’s real sea laws rank a ship’s crew this way. The wording here is shortened." },
  { by: "Nakhoda Rahim, captain from Cambay", ask: "Read his cargo list", title: "What the captain carries home", jawi: ["لاد", "چڠکيه", "بوه ڤال", "تيمه"], rumi: "Lada. Cengkih. Buah pala. Timah.", means: "Pepper. Cloves. Nutmeg. Tin.", true: "The list is made up for the game. Ships did leave Melaka with these goods." },
  { by: "Imam Yusuf", ask: "Look at his page", title: "The first line", jawi: ["بسم الله الرحمن الرحيم"], rumi: "Bismillahirrahmanirrahim.", means: "In the name of God, the Most Gracious, the Most Merciful.", true: "" },
  { by: "Tun Kadir, keeper of the hall", ask: "Look at the letter he is keeping", title: "A letter from a friendly raja", seal: "الواثق بالله", jawi: ["اين سورت کاسيه", "سورت داتڠ کڤد ايهندا سلطان ملاک", "دنيا عالم ايله يڠ مها بسر"], rumi: "Ini surat kasih, surat datang kepada ayahanda Sultan Melaka, dunia alam ialah yang maha besar.", means: "This is a letter of affection, a letter that comes to my father the Sultan of Melaka, the greatest in all the world. The seal: He who trusts in God.", true: "This letter is made up, but its opening is borrowed from a real one, sent by Sultan Abu Hayat of Ternate to the King of Portugal in 1522. The words on the seal are the most common ones on real Malay seals of later times." },
  { by: "Encik Latif, harbour master’s clerk", ask: "Read the rule by his side", title: "The harbour master’s law", aside: true, jawi: ["فصل ڤد مڽتاکن حکم شهبندر ايت", "ياءيت مڠحکمکن سݢل داݢڠ", "دان انق يتيم دان سݢل يڠ ترانياي"], rumi: "Fasal pada menyatakan hukum Syahbandar itu, iaitu menghukumkan segala dagang dan anak yatim dan segala yang teraniaya.", means: "On the harbour master’s law: he is the judge of all foreign traders, of orphans, and of everyone who has been wronged.", true: "Quoted from the Hukum Kanun Melaka, the real laws of Melaka, which survive in later copies. The Jawi here is spelled out again from a printed Rumi text." },
  { by: "Ah Seng, sailor", ask: "Look at the lines he has copied", title: "The poem for Melaka’s hill", script: "zh-Hant", jawi: ["西南巨海中國通", "輸天灌地億載同"], rumi: "Xīnán jù hǎi Zhōngguó tōng, shū tiān guàn dì yì zǎi tóng.", means: "The great sea of the south-west reaches China. It fills the sky and waters the earth, the same for a hundred million years.", true: "Quoted. The Yongle emperor of China wrote this for a stone on Melaka’s hill in 1405, and these are its first two lines. Ah Seng’s copy is made up." },
  { by: "Cik Melor, a merchant’s wife", ask: "Read the letter from her husband", title: "A trader writes home", jawi: ["سورت داتڠ کڤد اديندا", "لاد سوده دبلي سڤوله بهارا", "اڠين بلوم برکيسر", "ننتيکن کاڤل"], rumi: "Surat datang kepada adinda. Lada sudah dibeli sepuluh bahara. Angin belum berkisar. Nantikan kapal.", means: "A letter to you, my dear. I have bought ten bahara of pepper. The wind has not turned yet. Wait for the ship.", true: "This letter is made up for the game. The bahara was a real weight for pepper, and ships really did wait here for the wind to turn." },
  { by: "Tok Wan, keeper of the store", ask: "Read his count", title: "The count of the rice", jawi: ["برس جاوا تيݢ کاروڠ", "برس سيام دوا کاروڠ", "ساتو کاروڠ بوچور", "ايم کلوار ايکوت ڤاݢر"], rumi: "Beras Jawa tiga karung. Beras Siam dua karung. Satu karung bocor. Ayam keluar ikut pagar.", means: "Rice from Java, three sacks. Rice from Siam, two sacks. One sack leaks. The hens get out through the fence.", true: "This count is made up for the game. Rice from Java and Siam really did feed Melaka." },
  { by: "Hang Wan, the Temenggung’s officer", ask: "Read the note by the door", title: "Repairs to the lock-up", jawi: ["بالق بلاکڠ لوڠݢر", "بلوم دباءيقي", "جاڠن بريتاهو ڤنچوري"], rumi: "Balak belakang longgar. Belum dibaiki. Jangan beritahu pencuri.", means: "The log at the back is loose. It has not been mended yet. Do not tell the thieves.", true: "This note is made up for the game." }
];

const MS_SAME = new Set(["The laws of the sea", "What the captain carries home", "The harbour master’s law", "A trader writes home", "The count of the rice", "Repairs to the lock-up"]);

export async function loadSurat({ world, folk }) {
  const box = document.createElement("div");
  box.id = "surat";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.innerHTML = '<div><h2></h2><section></section><p class="rumi"></p><p></p><small></small><nav></nav></div>';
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
    jawi.className = o.coin ? "coin" : o.script ? "hanzi" : "";
    jawi.lang = o.script ?? "ms-Arab";
    jawi.dir = o.script ? "ltr" : "rtl";
    jawi.replaceChildren(...[...o.seal ? [o.seal] : [], ...o.jawi].map((t) => Object.assign(document.createElement("div"), { textContent: t, className: t === o.seal ? "seal" : "" })));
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
        if (d < 2.2 && Math.abs(p.y - h.feet) < 1.2 && (d < 0.4 || (sin(h.heading) * dx + cos(h.heading) * dz) / d > 0.4)) {
          const read = { text: say(o.ask), label: "Read", go: () => open(o) };
          if (o.aside && h.offer) h.acts.push({ ...read, label: say(read.label), key: "B" });
          else h.offer = read;
          return;
        }
      }
    }
  };
}
