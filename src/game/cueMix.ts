import type { ActionCue } from "./actionSounds";
import type { Cue } from "./gameplayAudio";
import type { MoveCue } from "./moveSounds";

export type GameCue = Cue | ActionCue | MoveCue;
export const VOICES = 4;
const priority: Record<GameCue, number> = {
  alarm: 5, hurt: 4, parry: 4, notice: 3, lightHit: 2, heavyHit: 2, takedown: 2,
  stone: 2, knife: 2, winded: 2, flame: 1, climb: 1, land: 1, hoof: 1,
  splash: 1, roll: 1, dirt: 1, timber: 1,
};

export const guardVolume = (metres: number) => Math.max(0, Math.min(1, (32 - metres) / 26));
export const isStep = (cue: GameCue) => cue === "dirt" || cue === "timber" || cue === "hoof";

interface Voice {
  cue: GameCue | null;
  until: number;
}

/** Prefer a free voice, otherwise replace the least important sound ending soonest.
 * A group of guards makes one warning. An alarm cuts through a notice immediately. */
export function chooseVoice(voices: readonly Voice[], cue: GameCue, now: number): number {
  let free = -1, replace = -1;
  let lowest = priority[cue], earliest = Infinity;
  for (let i = 0; i < voices.length; i++) {
    const { cue: playing, until } = voices[i];
    if (!playing || until <= now) {
      if (free < 0) free = i;
      continue;
    }
    if (playing === "alarm" && (cue === "alarm" || cue === "notice")) return -1;
    if (playing === "notice" && cue === "notice") return -1;
    if (playing === "notice" && cue === "alarm") return i;
    if (isStep(playing) && isStep(cue)) return i;
    const rank = priority[playing];
    if (rank < lowest || (rank === lowest && until < earliest)) {
      replace = i;
      lowest = rank;
      earliest = until;
    }
  }
  return free >= 0 ? free : replace;
}
