import { describe, expect, it } from "vitest";
import type { ChronicleData } from "./chronicle";
import { tellHikayat } from "./hikayat";
import { DICTS, LANGS } from "./i18n";
import { PEOPLE } from "./kitab";
import { LEVELS } from "./levels";

describe("Jebat, the hero", () => {
  it("is the one chosen, in the opening and the missions that name him", () => {
    for (const lang of LANGS) for (const k of ["intro.4", "mission.harbour.story", "mission.kota.story"]) expect(DICTS[lang][k], `${k} ${lang}`).toContain("Jebat");
  });
  it("leaves Hang Tuah to legend: named only where he is called one", () => {
    const named = (lang: "ms" | "en") => Object.keys(DICTS[lang]).filter((k) => /Hang (Tuah|Jebat)/.test(DICTS[lang][k])).sort();
    const LEGEND = ["hud.credits.legend", "kitab.person.jebat.text", "kitab.person.tuah.text", "kitab.person.tuah.title", "title.credits.4"];
    for (const lang of LANGS) expect(named(lang)).toEqual(LEGEND);
  });
  it("is marked invented in the Kitab, and the legend marked and cited", () => {
    const by = new Map(PEOPLE.map((p) => [p.id, p]));
    expect(by.get("jebat")!.kind).toBe("rekaan");
    expect(by.get("tuah")!.kind).toBe("legenda");
    expect(by.get("tuah")!.sumber!.length).toBeGreaterThan(0);
    for (const p of PEOPLE) for (const lang of LANGS) for (const k of ["title", "text"]) expect(DICTS[lang][`kitab.person.${p.id}.${k}`], p.id).toBeTruthy();
  });
  it("has his name in the hikayat of every mission begun from the start", () => {
    for (const l of LEVELS)
      for (const lang of LANGS)
        for (let seed = 1; seed < 8; seed++) {
          const log: ChronicleData = { levelId: l.id, seed, guards: 8, events: [{ t: 0, k: "start", from: "start" }, { t: 60, k: "end", won: true, reason: null }] };
          expect(tellHikayat(log, l, { time: 60, alerts: 0 }, lang), `${l.id} ${lang} ${seed}`).toContain("Jebat");
        }
  });
});
