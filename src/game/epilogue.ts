import { MISSION_OF } from "./chapters";
import { DICTS } from "./i18n";
import type { SaveData } from "./save";

/** Check the previous save before recordWin marks the mission complete. */
export function firstKotaWin(before: SaveData, mission: string) {
  return mission === MISSION_OF.kota && !before.missions[mission]?.completed;
}

// Give the longer translation time to be read, including the fade in.
export const EPILOGUE = ["date", "map", "fall", "sheath", "trust", "departure", "note"].map((part) => {
  const key = "epilogue." + part;
  const length = Math.max(DICTS.ms[key].length, DICTS.en[key].length);
  return { key, ms: Math.max(3200, 1500 + 53 * length), note: part === "note" };
});
