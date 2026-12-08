// Context-sensitive actions for touch and gamepad (no DOM). Fewer buttons: one "action" and one "defend" control
// resolve to the key the keyboard would use. Resolve on press and remember the code until release (see Held).

export interface ActionCtx {
  /** an alert guard is close (hud.combat) */
  combat: boolean;
  /** a guard is winding up a strike (hud.incoming) */
  incoming: boolean;
  /** a body is on the player's shoulder (hud.carrying) */
  carrying: boolean;
  /** the takedown prompt is showing (hud.prompt === "§play.prompt.takedown") */
  takedownPrompt: boolean;
  /** a body is within reach (hud.canCarry) */
  canCarry: boolean;
}

export const TAKEDOWN_PROMPT = "§play.prompt.takedown";

export function ctxFromHud(h: { combat: boolean; incoming: boolean; carrying: boolean; prompt: string; canCarry?: boolean }): ActionCtx {
  return { combat: h.combat, incoming: h.incoming, carrying: h.carrying, takedownPrompt: h.prompt === TAKEDOWN_PROMPT, canCarry: !!h.canCarry };
}

/** Touch action button: strike or stab, else carry / drop. */
export function action(c: ActionCtx): "KeyE" | "KeyF" {
  if (c.takedownPrompt || c.combat) return "KeyE";
  if (c.carrying || c.canCarry) return "KeyF";
  return "KeyE";
}

/** Defend button: parry an incoming blow, otherwise roll. */
export function defend(c: ActionCtx): "KeyR" | "KeyX" {
  return c.incoming ? "KeyR" : "KeyX";
}

/** Gamepad Cross: jump / climb, or dodge in a fight. */
export function padCross(c: ActionCtx): "Space" | "KeyX" {
  return c.combat ? "KeyX" : "Space";
}

/** Gamepad Circle: interact (carry / drop), or parry in a fight. */
export function padCircle(c: ActionCtx): "KeyF" | "KeyR" {
  return c.combat ? "KeyR" : "KeyF";
}

/** Gamepad View / Share: what the keyboard has on G (fish, ride to the marker) or Z (rest, sleep). */
export function padExtra(use: readonly UseKind[]): "KeyG" | "KeyZ" {
  const first = use.find((u) => USE_KEY[u] === "KeyG" || USE_KEY[u] === "KeyZ");
  return first ? (USE_KEY[first] as "KeyG" | "KeyZ") : "KeyZ";
}

/** UI label keys (touch.* strings) for what the action button will do. */
export function actionLabel(c: ActionCtx): "touch.stab" | "touch.strike" | "touch.carry" | "touch.drop" {
  if (action(c) === "KeyF") return c.carrying ? "touch.drop" : "touch.carry";
  return c.combat && !c.takedownPrompt ? "touch.strike" : "touch.stab";
}

export function defendLabel(c: ActionCtx): "touch.parry" | "touch.roll" {
  return defend(c) === "KeyR" ? "touch.parry" : "touch.roll";
}

/** Remembers the code resolved at press time so down and up always match, even if the context changes mid-press. */
export class Held {
  private m = new Map<string | number, string>();
  press(id: string | number, code: string): string {
    this.m.set(id, code);
    return code;
  }
  release(id: string | number): string | undefined {
    const c = this.m.get(id);
    this.m.delete(id);
    return c;
  }
}

/** on foot, riding, in a sampan, swimming */
export type Mode = "foot" | "horse" | "boat" | "swim";

/** what a situation offers (HudState.use): each is one touch button */
export type UseKind = "sleep" | "rest" | "getUp" | "mount" | "dismount" | "ride" | "stopRide" | "board" | "ashore" | "take" | "climbUp" | "force" | "talk" | "store" | "loot" | "callHorse" | "callBoat" | "pelana" | "petak" | "pull" | "fish" | "strike";

/** the key each situation's button presses (what the keyboard prompt names) */
export const USE_KEY: Record<UseKind, string> = {
  sleep: "KeyZ",
  rest: "KeyZ",
  getUp: "KeyZ",
  mount: "KeyE",
  dismount: "KeyE",
  ride: "KeyG",
  stopRide: "KeyG",
  board: "KeyE",
  ashore: "KeyE",
  take: "KeyE",
  climbUp: "Space",
  force: "KeyE",
  talk: "KeyT",
  store: "KeyE",
  loot: "KeyE",
  callHorse: "KeyH",
  callBoat: "KeyH",
  pull: "KeyE",
  fish: "KeyG",
  strike: "KeyG",
  pelana: "KeyT",
  petak: "KeyT",
};

export interface TouchHud {
  combat: boolean;
  incoming: boolean;
  carrying: boolean;
  prompt: string;
  canCarry?: boolean;
  mode?: Mode;
  guardsNear?: boolean;
  use?: UseKind[];
}

/** grid cells (row / column of the 3x3 corner grid) for each button shown; a button left out is not drawn */
export interface TouchLayout {
  act?: string;
  def?: string;
  tool?: string;
  jump?: string;
  crouch?: string;
  use: { kind: UseKind; cell: string }[];
}

/**
 * Which touch buttons the situation needs, and where. Calm on foot: jump, crouch and the tool, plus whatever the place
 * offers (sleep under a roof, mount a horse, take the item). A guard about: strike and roll / parry join them in their
 * fixed places. Riding or in a sampan: the tool and what works there; swimming: diving and what works there. The tool
 * keeps the top corner wherever it shows (tap to throw, hold for the wheel), as the controller's L1 always works.
 */
export function touchLayout(h: TouchHud): TouchLayout {
  const c = ctxFromHud(h);
  const mode = h.mode ?? "foot";
  const use = h.use ?? [];
  const out: TouchLayout = { use: [] };
  const free: string[] = [];
  if (mode === "foot") {
    const fight = h.combat || h.incoming || !!h.guardsNear || c.takedownPrompt;
    out.tool = "1 / 3";
    out.jump = "2 / 3";
    if (fight) {
      out.act = "3 / 3";
      out.def = "3 / 2";
      out.crouch = "3 / 1";
      free.push("2 / 2", "1 / 2");
    } else if (c.carrying || c.canCarry) {
      out.act = "3 / 3";
      out.crouch = "3 / 2";
      free.push("2 / 2", "1 / 2");
    } else {
      out.crouch = "3 / 2";
      free.push("3 / 3", "2 / 2", "1 / 2");
    }
  } else if (mode === "swim") {
    out.crouch = "3 / 2"; // dive
    free.push("3 / 3", "2 / 3");
  } else {
    out.tool = "1 / 3";
    free.push("3 / 3", "2 / 3", "3 / 2");
  }
  // the situation's own buttons take the cells nearest the thumb; resting waits out of the way in the farthest one left
  const main = use.filter((k) => k !== "rest");
  main.forEach((kind, i) => {
    if (free[i]) out.use.push({ kind, cell: free[i] });
  });
  if (use.includes("rest") && main.length < free.length) out.use.push({ kind: "rest", cell: free[free.length - 1] });
  return out;
}
