import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { trMsg } from "./hudMsg";
import { DICTS } from "./i18n";
import { KAPITAN, KapitanRules } from "./kapitan";
import { PLACES } from "./kitab";

const code = (dir: string): { file: string; text: string }[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "strings" ? [] : code(file);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [{ file, text: readFileSync(file, "utf8") }] : [];
  });
const SRC = code(path.resolve(__dirname, ".."));
const KEYS = Object.keys(DICTS.ms);

describe("what the player reads is in the dictionaries", () => {
  it("no words are written straight into a toast or a note to the Kapitan", () => {
    const loose = SRC.flatMap(({ file, text }) => [...text.matchAll(/\b(?:toast|note)\(\s*(["'`])[^"'`]*[a-z] [^"'`]*\1/g)].map((m) => `${path.basename(file)}: ${m[0]}`));
    expect(loose).toEqual([]);
  });

  it("every HUD message asked for by name is there, in Malay and in English", () => {
    let seen = 0;
    const missing: string[] = [];
    for (const { file, text } of SRC) {
      for (const [, key] of text.matchAll(/hudMsg\(\s*"([^"]+)"\s*[,)]/g)) {
        seen++;
        if (!DICTS.ms[key] || !DICTS.en[key]) missing.push(`${path.basename(file)}: ${key}`);
      }
      // a key with a part filled in: some key must begin so
      for (const [, start] of text.matchAll(/hudMsg\(\s*`([^`$]+)\$\{/g)) {
        seen++;
        if (!KEYS.some((k) => k.startsWith(start))) missing.push(`${path.basename(file)}: ${start}...`);
      }
    }
    expect(missing).toEqual([]);
    expect(seen).toBeGreaterThan(100);
  });

  it("the Kapitan is told why in both languages, with the seconds filled in", () => {
    const rules = new KapitanRules();
    rules.sync(1);
    const refused = [rules.check({ k: "alarm" }, 0, "paused")];
    rules.commit({ k: "lantern", x: 0, z: 0 }, 0);
    refused.push(rules.check({ k: "lantern", x: 9, z: 9 }, 0.5, "playing"));
    for (let i = 1; i < KAPITAN.lanterns; i++) rules.commit({ k: "lantern", x: 0, z: 0 }, 0);
    refused.push(rules.check({ k: "lantern", x: 9, z: 9 }, 9999, "playing"));
    rules.commit({ k: "alarm" }, 0);
    refused.push(rules.check({ k: "alarm" }, 9999, "playing"));
    for (const why of refused) {
      expect(why).not.toBeNull();
      const [ms, en] = [trMsg("ms", why!), trMsg("en", why!)];
      expect(ms).not.toBe(en);
      for (const s of [ms, en]) expect(s).not.toMatch(/[§{}]/);
    }
  });

  it("every Kitab place has its title in both languages, for the toast when it is found", () => {
    for (const p of PLACES) for (const lang of ["ms", "en"] as const) expect(DICTS[lang][`kitab.place.${p.id}.title`], p.id).toBeTruthy();
  });
});
