import { expect, it } from "vitest";
import { MISSION_OF } from "./chapters";
import { EPILOGUE, firstKotaWin } from "./epilogue";
import { DICTS, LANGS } from "./i18n";
import { defaultSave, parseSave, recordStart, recordWin, resetProgress } from "./save";

it("automatically shows the epilogue only on the first Kota Batu win, even from a checkpoint", () => {
  const mission = MISSION_OF.kota;
  const before = recordStart(defaultSave(), mission);
  expect(firstKotaWin(before, MISSION_OF.harbour)).toBe(false);
  expect(firstKotaWin(before, mission)).toBe(true);
  const win = recordWin(before, { time: 60, alerts: 0, fromStart: false }, mission);
  const saved = parseSave(JSON.stringify(win.data));
  expect(firstKotaWin(recordStart(saved, mission), mission)).toBe(false);
  expect(firstKotaWin(resetProgress(saved), mission)).toBe(true);
});

it("respects previous wins in old saves without a separate seen flag", () => {
  const old = parseSave(JSON.stringify({ version: 2, missions: { "kota-batu": { completed: true } } }));
  expect(firstKotaWin(old, MISSION_OF.kota)).toBe(false);
});

it("gives six bilingual captions and the closing historical note time to be read", () => {
  expect(EPILOGUE.map(line => line.note)).toEqual([false, false, false, false, false, false, true]);
  for (const { key, ms } of EPILOGUE) {
    for (const lang of LANGS) {
      const text = DICTS[lang][key];
      expect(text).toBeTruthy();
      expect(ms).toBeGreaterThan(1000 + 50 * text.length);
    }
  }
  expect(DICTS.ms["epilogue.departure"]).toContain("seorang diri");
  expect(DICTS.en["epilogue.departure"]).toContain("alone");
});
