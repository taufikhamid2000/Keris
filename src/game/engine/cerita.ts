// The story missions told in the town: who has the next one, going to it from there, and coming back (../cerita.ts).
import { STORY, isUnlocked } from "../chapters";
import { dayOnly, lastTale, nextTale, talesDone, tellerAt, tells, type Told } from "../cerita";
import { dayPart } from "../homes";
import { dayFraction } from "../daycycle";
import { dist2D, type Vec2 } from "../logic";
import { t as tr } from "../i18n";
import { hudMsg } from "../hudMsg";
import { getSaveStore } from "../save";
import type { Person } from "../folk";
import type { World } from "../world";
import { type ChatOpt, type StoryMark } from "./types";
import { terrainAt } from "./shared";
import type { Game } from "./index";

export const cerita = {
  /** the missions done, as the save has them now */
  told(this: Game): Told {
    return getSaveStore().get();
  },

  /** whether this person tells of that mission */
  tellsOf(this: Game, level: string | null, q: Person): boolean {
    return !!level && this.def.world === "melaka" && q.house !== undefined && tells(level, { asset: q.asset, x: q.x, z: q.z, id: this.knownAs(q), ulama: q.ulama });
  },

  /** the mission this person has to tell of now */
  taleWith(this: Game, q: Person): string | null {
    const next = nextTale(this.told());
    return this.tellsOf(next, q) ? next : null;
  },

  /** What a teller says first: of the mission just done (once), or of theirs left undone. Null: their usual greeting. */
  taleHello(this: Game, q: Person): string | null {
    const last = lastTale(this.told());
    if (last !== this.taleSaid && this.tellsOf(last, q)) {
      this.taleSaid = last;
      return `cerita.${last}.after`;
    }
    const next = this.taleWith(q);
    return next && next === this.taleTried ? "cerita.back" : null;
  },

  /** The mission spoken of: told, put off, or gone to. */
  pickStory(this: Game, o: "story" | "storyGo" | "storyNo"): void {
    const c = this.chat;
    const level = c?.who && this.taleWith(c.who);
    if (!c || !level) return;
    if (o === "storyGo") {
      this.goTale(level);
      return;
    }
    const rest = c.opts.filter((x) => !["story", "storyGo", "storyNo", "bye"].includes(x));
    const to: ChatOpt[] = o === "story" ? ["storyGo", "storyNo"] : ["story"];
    c.line = [hudMsg(o === "story" ? `cerita.${level}.ask` : "cerita.no")];
    c.opts = [...rest, ...to, "bye"];
    // put off: the way out is under the hand, not the question again
    c.sel = o === "story" ? rest.length : c.opts.length - 1;
  },

  /** Off to the mission: the map is changed at the end of the frame, as a gate does it. */
  goTale(this: Game, level: string): void {
    if (this.pendingTravel || !isUnlocked(this.told(), level)) return;
    this.closeChat();
    this.storyBack = level;
    this.taleTried = level;
    this.pendingTravel = { to: level };
  },

  /** A mission begun while away from the town (the next one, from the end screen): it is its teller they come back to. */
  followTale(this: Game): void {
    if (this.storyBack && STORY.includes(this.def.id)) this.storyBack = this.def.id;
  },

  /** where the player comes back to the town, or null when it is not from a mission */
  backAt(this: Game): Vec2 | null {
    return this.storyBack && this.def.world === "melaka" ? tellerAt(this.storyBack, this.jobLog, dayPart(dayFraction(this.dayT))) : null;
  },

  /** Back in the town from a mission: set down on clear ground by the one who told of it, facing them. */
  arriveBack(this: Game, w: World): void {
    const to = this.backAt();
    this.storyBack = null;
    const at = to && this.clearSpot(w, to, 40);
    if (!at) return;
    Object.assign(this.p, { x: at.x, y: terrainAt(at.x, at.z), z: at.z });
    this.p.yaw = this.camYaw = Math.atan2(to.x - at.x, to.z - at.z) || this.p.yaw;
  },

  /** the next mission's teller, for the maps: null once the story is done, undefined off the open map */
  storyMark(this: Game): StoryMark | null | undefined {
    if (this.def.world !== "melaka") return undefined;
    const level = nextTale(this.told());
    if (!level) return null;
    const at = tellerAt(level, this.jobLog, dayPart(dayFraction(this.dayT)));
    return { level, x: at.x, z: at.z, goal: this.storyGoal(), done: talesDone(this.told()), total: STORY.length };
  },

  /** the HUD's line on the story: who to go and see, or that they are not to be seen at this hour */
  storyGoal(this: Game): string {
    const level = this.def.world === "melaka" ? nextTale(this.told()) : null;
    if (!level) return "";
    const part = dayPart(dayFraction(this.dayT));
    const away = part === "night" || (part === "evening" && dayOnly(level));
    const shut = away && dist2D(this.p, tellerAt(level, this.jobLog, part)) < 40;
    return hudMsg(shut ? "cerita.shut" : "cerita.goal", { who: tr(this.lang, `cerita.${level}.who`) });
  },
};

export type CeritaSystem = typeof cerita;
