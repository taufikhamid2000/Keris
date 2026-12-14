import { describe, expect, it } from "vitest";
import { hudMsg, hudMsgKey, trMsg } from "./hudMsg";
import { PANTUN_TUNE, REHEARSALS, SENTRIES, pantunById, pantunTitle } from "./pantun";
import { PantunGates } from "./pantunGates";
import { t } from "./i18n";

const at = (s: { x: number; z: number }) => ({ x: s.x, y: 0, z: s.z });

/** the gates, what they said on the screen, and a run up to sentry i with the dialogue open */
function setup() {
  const toasts: string[] = [];
  const gates = new PantunGates({ toast: (m) => toasts.push(m), learn: () => {} });
  const open = (i: number) => {
    const p = at(SENTRIES[i]);
    expect(gates.tryOpen(p)).toBe(true);
    return p;
  };
  /** which option is right: the one the dialogue marks once its pantun is known */
  const answer = (right: boolean) => {
    gates.setKnown(REHEARSALS.map((r) => r.pantun));
    const c = gates.hud().choice!;
    return right ? c.known! : (c.known! + 1) % c.options.length;
  };
  return { toasts, gates, open, answer };
}

/** the message is a key with its own words in each language, and nothing is left unfilled */
function bothLanguages(m: string): { ms: string; en: string } {
  expect(hudMsgKey(m), m).not.toBeNull();
  const said = { ms: trMsg("ms", m), en: trMsg("en", m) };
  expect(said.ms).not.toBe(said.en);
  for (const s of Object.values(said)) expect(s).not.toMatch(/[{}§]/);
  return said;
}

describe("what the gates say on the screen", () => {
  it("asks for an answer in the player's language", () => {
    bothLanguages(setup().gates.prompt(at(SENTRIES[0])));
  });

  it("a right answer names the gate in the player's language, and the disguise wears off in it", () => {
    SENTRIES.forEach((s, i) => {
      const { toasts, gates, open, answer } = setup();
      const p = open(i);
      gates.pick(answer(true), p, []);
      const said = bothLanguages(toasts[0]);
      expect(said.ms).toContain(t("ms", `pantun.sentry.${s.id}`));
      expect(said.en).toContain(t("en", `pantun.sentry.${s.id}`));
      expect(said.en).toContain(String(PANTUN_TUNE.disguiseT));
      gates.update(PANTUN_TUNE.disguiseT + 1, p, []);
      bothLanguages(toasts[1]);
    });
  });

  it("a wrong answer, and stepping back", () => {
    const { toasts, gates, open, answer } = setup();
    const p = open(0);
    gates.pick(answer(false), p, []);
    open(1);
    gates.key("KeyX", at(SENTRIES[1]), []);
    expect(toasts).toHaveLength(2);
    toasts.forEach(bothLanguages);
  });

  it("an overheard pantun goes by its title in the player's language", () => {
    const { toasts, gates } = setup();
    const r = REHEARSALS[0];
    for (let i = 0; i < 100 && !toasts.length; i++) gates.update(1, at(r), []);
    const said = bothLanguages(toasts[0]);
    const id = pantunById(r.pantun)!.id;
    expect(said.ms).toContain(pantunTitle("ms", id));
    expect(said.en).toContain(pantunTitle("en", id));
  });
});

it("a message inside a message is put in the same language; plain text is left alone", () => {
  const m = hudMsg("pantun.hint.heard", { where: hudMsg("pantun.where.rusa") });
  expect([trMsg("ms", m), trMsg("en", m)]).toEqual(["Terdengar di pasar kampung", "Overheard in the kampung market"]);
  expect(trMsg("en", hudMsg("pantun.hint.heard", { where: "Melaka" }))).toBe("Overheard in Melaka");
});
