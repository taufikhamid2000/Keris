import { describe, expect, it } from "vitest";
import { PAD_VIEW, buttonName, cleanKeys, cleanPad, nameButtons, padSlot, padStyle, rebindKey, rebindPad, translateKey, type Hands } from "./controls";
import { padExtra } from "./context";
import { DICTS } from "./i18n";

const hands = (patch: Partial<Hands> = {}): Hands => ({ device: "keys", style: "xbox", keys: {}, pad: {}, ...patch });
const touch = (code: string) => `<${code}>`;

describe("moving keys", () => {
  it("leaves every key alone until one is moved", () => {
    expect(translateKey({}, "KeyE")).toBe("KeyE");
    expect(translateKey({}, "Escape")).toBe("Escape");
  });

  it("swaps two actions' keys, so neither is lost or doubled", () => {
    const b = rebindKey({}, "KeyE", "KeyF");
    expect(translateKey(b, "KeyF")).toBe("KeyE");
    expect(translateKey(b, "KeyE")).toBe("KeyF");
    expect(rebindKey(b, "KeyE", "KeyE")).toEqual({});
  });

  it("frees the old key when the new one was unused", () => {
    const b = rebindKey({}, "KeyE", "KeyP");
    expect(translateKey(b, "KeyP")).toBe("KeyE");
    expect(translateKey(b, "KeyE")).toBeNull();
  });

  it("keeps menu keys for the menus, and drops saved bindings that clash", () => {
    expect(rebindKey({}, "KeyE", "Escape")).toEqual({});
    expect(rebindKey({}, "KeyE", "ArrowUp")).toEqual({});
    expect(cleanKeys({ KeyE: "KeyF" })).toEqual({});
    expect(cleanKeys({ KeyE: "KeyF", KeyF: "KeyE", junk: "KeyZ" })).toEqual({ KeyE: "KeyF", KeyF: "KeyE" });
  });
});

describe("moving controller buttons", () => {
  it("swaps buttons and reads a press as the slot it now does", () => {
    const b = rebindPad({}, 0, 2);
    expect(padSlot(b, 2)).toBe(0);
    expect(padSlot(b, 0)).toBe(2);
    expect(padSlot(b, 9)).toBe(9);
    expect(rebindPad({}, 0, 9)).toEqual({});
    expect(cleanPad({ 0: 2 })).toEqual({});
    expect(cleanPad({ 0: 2, 2: 0 })).toEqual({ 0: 2, 2: 0 });
  });

  it("knows a PlayStation controller from the rest", () => {
    expect(padStyle("DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)")).toBe("ps");
    expect(padStyle("Wireless Controller")).toBe("ps");
    expect(padStyle("Xbox 360 Controller (XInput STANDARD GAMEPAD)")).toBe("xbox");
    expect(padStyle("Xbox Wireless Controller")).toBe("xbox");
  });

  it("gives View whatever the place has on G or Z", () => {
    expect(padExtra(["mount", "fish"])).toBe("KeyG");
    expect(padExtra(["sleep"])).toBe("KeyZ");
    expect(padExtra([])).toBe("KeyZ");
  });
});

describe("naming buttons in the game's text", () => {
  const line = "[KeyE]  Take it · [KeyX]  Roll";

  it("follows the device", () => {
    expect(nameButtons(line, hands(), touch)).toBe("E  Take it · X  Roll");
    expect(nameButtons(line, hands({ device: "pad", style: "ps" }), touch)).toBe("□  Take it · ✕  Roll");
    expect(nameButtons(line, hands({ device: "touch" }), touch)).toBe("Take it · Roll");
    expect(nameButtons("press [KeyE] to go ashore", hands({ device: "touch" }), touch)).toBe("press <KeyE> to go ashore");
  });

  it("follows the player's own layout", () => {
    expect(nameButtons(line, hands({ keys: { KeyE: "KeyP" } }), touch)).toContain("P  Take it");
    expect(buttonName(hands({ device: "pad", pad: { 2: 3, 3: 2 } }), "KeyE", touch)).toBe("Y");
    expect(buttonName(hands({ device: "pad" }), "KeyZ", touch)).toBe("View");
    expect(PAD_VIEW).toBe(8);
  });

  it("names the map button: Esc on keys, the touchpad on a DualSense", () => {
    expect(nameButtons("Open the map ([Map])", hands(), touch)).toBe("Open the map (Esc)");
    expect(nameButtons("Open the map ([Map])", hands({ device: "pad", style: "ps" }), touch)).toBe("Open the map (Touchpad)");
    expect(buttonName(hands({ device: "pad", style: "ps" }), "Escape", touch)).toBe("Options");
  });

  it("reads the four move keys as one stick", () => {
    expect(nameButtons("[KeyW][KeyA][KeyS][KeyD] rides", hands(), touch)).toBe("WASD rides");
    expect(nameButtons("[KeyW][KeyA][KeyS][KeyD] rides", hands({ device: "pad" }), touch)).toBe("L rides");
  });

  it("has a touch name for every button a line can ask for, and no key written out beside a prompt", () => {
    for (const lang of ["ms", "en"] as const)
      for (const [key, text] of Object.entries(DICTS[lang])) {
        for (const [, code] of text.matchAll(/\[(Key[A-Z]|Space|ShiftLeft|Tab)\]/g)) expect(DICTS[lang][`btn.touch.${code}`], `${key} ${code}`).toBeTruthy();
        if (key.startsWith("play.prompt.")) expect(text, key).not.toMatch(/(^|· )([A-Z]|Space)  /);
      }
  });
});
