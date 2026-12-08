import { describe, expect, it } from "vitest";
import { Held, USE_KEY, action, actionLabel, defend, defendLabel, padCircle, padCross, touchLayout, type ActionCtx } from "./context";

const base: ActionCtx = { combat: false, incoming: false, carrying: false, takedownPrompt: false, canCarry: false };
const c = (o: Partial<ActionCtx>): ActionCtx => ({ ...base, ...o });

describe("action", () => {
  it("defaults to E", () => expect(action(base)).toBe("KeyE"));
  it("takedown prompt beats carry", () => expect(action(c({ takedownPrompt: true, canCarry: true, carrying: true }))).toBe("KeyE"));
  it("combat beats carry", () => expect(action(c({ combat: true, canCarry: true }))).toBe("KeyE"));
  it("carrying drops with F", () => expect(action(c({ carrying: true }))).toBe("KeyF"));
  it("a body in reach is carried with F", () => expect(action(c({ canCarry: true }))).toBe("KeyF"));
});

describe("defend", () => {
  it("parries when a blow is incoming", () => expect(defend(c({ incoming: true }))).toBe("KeyR"));
  it("rolls otherwise", () => expect(defend(base)).toBe("KeyX"));
});

describe("labels", () => {
  it("match the action", () => {
    expect(actionLabel(base)).toBe("touch.stab");
    expect(actionLabel(c({ combat: true }))).toBe("touch.strike");
    expect(actionLabel(c({ combat: true, takedownPrompt: true }))).toBe("touch.stab");
    expect(actionLabel(c({ canCarry: true }))).toBe("touch.carry");
    expect(actionLabel(c({ carrying: true }))).toBe("touch.drop");
    expect(defendLabel(c({ incoming: true }))).toBe("touch.parry");
    expect(defendLabel(base)).toBe("touch.roll");
  });
});

describe("pad Cross / Circle", () => {
  it("jump and interact when calm", () => {
    expect(padCross(base)).toBe("Space");
    expect(padCircle(base)).toBe("KeyF");
  });
  it("dodge and parry in combat", () => {
    expect(padCross(c({ combat: true }))).toBe("KeyX");
    expect(padCircle(c({ combat: true }))).toBe("KeyR");
  });
});

describe("Held", () => {
  it("releases the code resolved at press, not the current context", () => {
    const h = new Held();
    h.press("act", action(base));
    expect(action(c({ carrying: true }))).toBe("KeyF");
    expect(h.release("act")).toBe("KeyE");
    expect(h.release("act")).toBeUndefined();
  });
});

describe("touchLayout", () => {
  const h = { combat: false, incoming: false, carrying: false, prompt: "" };
  it("calm on foot: no strike or roll; the tool in its corner; the place's action in the main spot", () => {
    const l = touchLayout({ ...h, use: ["sleep"] });
    expect(l.act).toBeUndefined();
    expect(l.def).toBeUndefined();
    expect(l.tool).toBe("1 / 3");
    expect(l.jump).toBeDefined();
    expect(l.use).toEqual([{ kind: "sleep", cell: "3 / 3" }]);
    expect(USE_KEY.sleep).toBe("KeyZ");
  });
  it("the tool keeps one corner on foot, calm, carrying or fighting, and rides along", () => {
    for (const o of [{}, { canCarry: true }, { carrying: true }, { guardsNear: true }, { combat: true }, { mode: "horse" as const }, { mode: "boat" as const }])
      expect(touchLayout({ ...h, ...o }).tool).toBe("1 / 3");
    expect(touchLayout({ ...h, mode: "swim" }).tool).toBeUndefined();
  });
  it("rest waits out of the thumb's way, and never pushes out the place's own buttons", () => {
    expect(USE_KEY.rest).toBe("KeyZ");
    expect(touchLayout({ ...h, use: ["rest"] }).use).toEqual([{ kind: "rest", cell: "1 / 2" }]);
    expect(touchLayout({ ...h, use: ["rest", "callHorse"] }).use).toEqual([
      { kind: "callHorse", cell: "3 / 3" },
      { kind: "rest", cell: "1 / 2" },
    ]);
    // every cell taken: rest is the one left off
    expect(touchLayout({ ...h, use: ["take", "talk", "fish", "rest"] }).use.map((u) => u.kind)).toEqual(["take", "talk", "fish"]);
    // a guard about leaves two cells
    expect(touchLayout({ ...h, guardsNear: true, use: ["talk", "rest"] }).use).toEqual([
      { kind: "talk", cell: "2 / 2" },
      { kind: "rest", cell: "1 / 2" },
    ]);
  });
  it("by a horse the button mounts and says so (not Tikam)", () => {
    const l = touchLayout({ ...h, use: ["mount"] });
    expect(l.act).toBeUndefined();
    expect(l.use[0].kind).toBe("mount");
  });
  it("a guard about brings the fighting buttons back, the place's action beside them", () => {
    const l = touchLayout({ ...h, guardsNear: true, use: ["take"] });
    expect(l.act).toBe("3 / 3");
    expect(l.def).toBeDefined();
    expect(l.tool).toBeDefined();
    expect(l.use[0].cell).toBe("2 / 2");
  });
  it("riding: only the riding buttons and the tool", () => {
    const l = touchLayout({ ...h, mode: "horse", use: ["ride", "dismount"] });
    expect(l.jump).toBeUndefined();
    expect(l.crouch).toBeUndefined();
    expect(l.tool).toBe("1 / 3");
    expect(l.use.map((u) => u.kind)).toEqual(["ride", "dismount"]);
  });
  it("a body to carry keeps the action button", () => expect(touchLayout({ ...h, canCarry: true }).act).toBe("3 / 3"));
});
