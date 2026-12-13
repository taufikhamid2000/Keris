import { describe, expect, it } from "vitest";
import { STORY } from "./chapters";
import { DICTS, LANGS } from "./i18n";
import { PEOPLE } from "./kitab";
import { KENALAN } from "./kenalan";

const MARK = { ms: "bulatan separuh hitam", en: "circle half blackened" };

describe("the Pakatan Bayang", () => {
  it("leaves its mark in three missions, in the order they are played", () => {
    for (const lang of LANGS) expect(STORY.filter((l) => DICTS[lang][`mission.${l}.winBody`].includes(MARK[lang]))).toEqual(["plans", "gualanun", "kota"]);
  });
  it("is not named before the cave, by anyone", () => {
    for (const lang of LANGS) {
      const named = Object.keys(DICTS[lang]).filter((k) => DICTS[lang][k].includes("Pakatan")).sort();
      expect(named).toEqual(["cerita.gualanun.after", "cerita.kota.after", "kitab.person.pakatan.text", "kitab.person.pakatan.title"]);
    }
  });
  it("is marked invented in the Kitab, on a page that waits for the cave", () => {
    expect(PEOPLE.find((p) => p.id === "pakatan")).toMatchObject({ kind: "rekaan", after: "gualanun" });
    for (const p of PEOPLE) if (p.after) expect(STORY).toContain(p.after);
  });
  it("has none of the six named townsfolk in it", () => {
    for (const lang of LANGS)
      for (const k of KENALAN) {
        const name = DICTS[lang][`kenalan.${k.id}.name`].split(",")[0];
        expect(DICTS[lang]["kitab.person.pakatan.text"]).not.toContain(name);
      }
  });
});
