import { describe, expect, it } from "vitest";
import type { Game } from "./engine";
import { objectives } from "./engine/objectives";
import { DICTS, t } from "./i18n";
import { BLOODY_KILLS, Dalang, type DalangCue } from "./wayang";

const CUES: DalangCue[] = ["begin", "resume", "checkpoint", "spotted", "body", "kill", "shadow", "escape"];

/** every line he has for a cue, as it is said, until the first comes round again */
function said(cue: DalangCue): string[] {
  const d = new Dalang();
  d.begin(true, false);
  const out: string[] = [];
  for (;;) {
    for (let i = 0; i < 400; i++) d.tick(0.1, 0); // he finishes what he was saying
    d.cue(cue);
    if (out.includes(d.line)) return out;
    out.push(d.line);
  }
}

describe("the dalang", () => {
  it("has every line in Malay and in English, and says all that are written", () => {
    const used = CUES.flatMap(said);
    for (const key of used) {
      expect(DICTS.ms[key], key).toBeTruthy();
      expect(DICTS.en[key], key).toBeTruthy();
      expect(DICTS.ms[key], key).not.toBe(DICTS.en[key]);
    }
    expect([...used].sort()).toEqual(Object.keys(DICTS.ms).filter((k) => k.startsWith("wayang.line.")).sort());
  });

  it("holds a line long enough to read in either language", () => {
    for (const key of said("resume")) {
      const d = new Dalang();
      d.begin(true, true);
      for (let i = 0; i < 10 * (3 + t("ms", key).length * 0.045) - 1; i++) d.tick(0.1, 0);
      expect(d.line).toBe(key);
    }
  });

  it("is silent when it is not a shadow play", () => {
    const d = new Dalang();
    d.begin(false, false);
    d.cue("spotted");
    expect(d.line).toBe("");
    expect(d.ending(0, "ms")).toBeNull();
  });

  it("ends the tale in the player's language, by how it was played", () => {
    const win = (lang: "ms" | "en", kills: number, alerts: number) => {
      const dalang = new Dalang();
      dalang.begin(true, false);
      for (let i = 0; i < kills; i++) dalang.cue("kill");
      return objectives.winText.call({ dalang, lang, run: { alerts } } as unknown as Game);
    };
    expect(win("ms", 0, 0).title).toBe("Kisah bayang yang tidak dilihat sesiapa");
    expect(win("en", 0, 0).title).toBe("The tale of the shadow no one saw");
    for (const [end, kills, alerts] of [["ghost", 0, 0], ["merciful", 1, 2], ["bloody", BLOODY_KILLS, 0]] as const)
      for (const lang of ["ms", "en"] as const) expect(win(lang, kills, alerts)).toEqual({ title: DICTS[lang][`wayang.end.${end}.title`], body: DICTS[lang][`wayang.end.${end}.body`] });
  });
});
