import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { BoxIndex } from "./boxIndex";
import { campfire } from "./campfire";
import type { Game } from "./engine";
import { forage } from "./engine/forage";
import { input } from "./engine/input";
import { map } from "./engine/map";
import { FISH } from "./engine/shared";
import { sky } from "./engine/sky";
import { catchFish, cleanFishingWallet, eatGrill, fishIds, GRILL } from "./food";
import { trMsg } from "./hudMsg";
import { t } from "./i18n";
import { defaultSave, parseSave } from "./save";
import { newStamina, stepStamina, TENAGA } from "./stamina";
import { BAG_CAP, BAG_MAX, defaultWallet, type Wallet } from "./trade";

describe("the catch journal", () => {
  it("changes species at midnight, still landing the two market sizes", () => {
    for (const [day, small, big] of [[0.99, "belanak", "siakap"], [1, "gelama", "sembilang"], [2, "belanak", "siakap"]] as const) {
      const a = catchFish(defaultWallet(), day, false, 0)!;
      const b = catchFish(a.w, day, true, 0)!;
      expect([a.id, b.id]).toEqual([small, big]);
      expect(b.w.bag).toEqual({ ikan_segar: 1, ikan_besar: 1 });
    }
    for (const id of fishIds) for (const lang of ["ms", "en"] as const)
      expect(t(lang, `food.species.${id}`)).not.toContain("food.");
  });

  it("keeps counts and best lengths after a shorter catch, eating and reloading", () => {
    const first = catchFish(defaultWallet(), 0, false, 0.999)!;
    const second = catchFish(first.w, 0, false, 0)!;
    const eaten = eatGrill(second.w, "ikan_segar", false)!;
    const save = parseSave(JSON.stringify({ ...defaultSave(), wallet: eaten.w }));
    expect(save.wallet.bag).toEqual({ ikan_segar: 1 });
    expect(cleanFishingWallet(save.wallet).catches).toEqual({ belanak: { count: 2, best: 32 } });
  });

  it("loads pre-journal wallets and drops impossible entries", () => {
    const old = { ...defaultWallet(), bag: { nasi: 1 } };
    expect(parseSave(JSON.stringify({ ...defaultSave(), wallet: old })).wallet).toEqual(old);
    expect(cleanFishingWallet({ ...old, catches: { unknown: {}, belanak: { count: 1, best: 500 }, siakap: { count: -2, best: 60 } } })).toEqual(old);
  });

  it("gives no record or reward when either bag limit is reached", () => {
    for (const bag of [{ ikan_segar: BAG_MAX }, { nasi: BAG_CAP - 5, buah: 5 }])
      expect(catchFish({ ...defaultWallet(), bag }, 0, false, 0)).toBeNull();
  });
});

function shore(boat = false) {
  const toast = vi.fn();
  const playCue = vi.fn();
  const g = {
    ...forage, ...sky, ...input, ...map, toast, playCue,
    scene: new THREE.Scene(), world: { waterLevel: (_x: number, z: number) => z >= 2 ? 0 : null, swimmable: () => true, clear: () => true },
    p: { x: 0, y: 0, z: 0, yaw: 0, grounded: true }, boat: boat ? { speed: 0 } : null, mounted: boat,
    guards: [], solid: new BoxIndex([]), dayT: 0, camYaw: 0, phase: "playing", keys: new Set(), pantun: { choosing: false },
    wallet: { ...defaultWallet(), arms: ["kail"] }, tenaga: newStamina(), hurtT: 1, weather: { skip: vi.fn() },
    hostileNear: () => false, setW: (w: Wallet) => { g.wallet = w; }, resume: () => { g.phase = "playing"; },
  } as unknown as Game;
  return { g, toast, playCue };
}

describe("the line", () => {
  it.each([false, true])("bows, pulls taut, rings once and lands just once (boat %s)", (boat) => {
    const { g, toast, playCue } = shore(boat);
    g.pressKey("KeyG");
    const f = g.fishing!;
    const line = f.rig.getObjectByName("tali") as THREE.Line;
    const pos = line.geometry.getAttribute("position");
    const sag = () => (pos.getY(0) + pos.getY(8)) / 2 - pos.getY(4);
    g.stepFishing(0.01);
    expect(sag()).toBeGreaterThan(0.2);
    g.stepFishing(f.next);
    g.stepFishing(0.05);
    expect(sag()).toBeCloseTo(0);
    expect(f.rig.getObjectByName("riak")!.visible).toBe(true);
    expect(playCue).toHaveBeenCalledTimes(1);
    g.pressKey("KeyG");
    g.landFish();
    expect(Object.values(g.catchBook()!)[0]?.count).toBe(1);
    expect(trMsg("en", toast.mock.calls.at(-1)![0])).toContain("cm");
    expect(g.scene.children).toHaveLength(0);
  });

  it("keeps the auto-paddle action with a destination", () => {
    const { g } = shore(true);
    Object.assign(g, { dest: { x: 10, z: 20 }, planRoute: () => [g.p, g.dest] });
    g.pressKey("KeyG");
    expect(g.autoRide).toBeTruthy();
    expect(g.fishing).toBeFalsy();
  });

  it("a missed bite relaxes again, and moving clears the rig without a catch", () => {
    const { g } = shore();
    g.fishKey();
    g.stepFishing(g.fishing!.next);
    g.stepFishing(FISH.bite + 0.1);
    expect(g.fishing!.bite).toBe(0);
    expect(g.fishing!.rig.getObjectByName("riak")!.visible).toBe(false);
    g.p.moving = true;
    g.stepFishing(0.05);
    expect(g.scene.children).toHaveLength(0);
    expect(g.catchBook()).toBeUndefined();
  });
});

describe("campfire", () => {
  function camp() {
    const { g } = shore();
    g.phase = "paused";
    g.wallet.bag = { ikan_besar: 2, nasi: 1 };
    return g;
  }

  it("grills one fish with one rice, eats once and prevents stacking", () => {
    const g = camp();
    g.grill("ikan_besar", true);
    expect(g.phase).toBe("playing");
    expect(campfire(g.scene)).toBeTruthy();
    g.stepRest(GRILL.seconds - 1);
    g.stepGrill();
    expect(g.grillLeft()).toBe(1);
    expect(g.wallet.bag).toEqual({ ikan_besar: 2, nasi: 1 });
    g.stepRest(1);
    g.stepGrill();
    g.stepGrill();
    expect(g.tenaga.fed).toBe(GRILL.rice);
    expect(g.wallet.bag).toEqual({ ikan_besar: 1 });
    expect(g.scene.children).toHaveLength(0);
    g.phase = "paused";
    g.grill("ikan_besar", false);
    expect(campfire(g.scene)).toBeUndefined();
  });

  it("movement cancels without charging and an absent ingredient blocks cooking", () => {
    const g = camp();
    delete g.wallet.bag.nasi;
    g.grill("ikan_besar", true);
    expect(campfire(g.scene)).toBeUndefined();
    g.grill("ikan_besar", false);
    g.p.moving = true;
    g.stepRest(0.05);
    g.stepGrill();
    expect(g.wallet.bag).toEqual({ ikan_besar: 2 });
    expect(g.scene.children).toHaveLength(0);
    expect(g.tenaga.fed).toBeUndefined();
  });

  it("keeps the fire off water", () => {
    const g = camp();
    g.p.z = 1;
    g.grill("ikan_besar", false);
    expect(g.scene.children).toHaveLength(0);
    expect(g.phase).toBe("paused");
  });

  it("checks both ingredients again before serving", () => {
    const g = camp();
    g.grill("ikan_besar", true);
    delete g.wallet.bag.nasi;
    g.stepRest(GRILL.seconds);
    g.stepGrill();
    expect(g.wallet.bag.ikan_besar).toBe(2);
    expect(g.tenaga.fed).toBeUndefined();
    expect(g.scene.children).toHaveLength(0);
  });

  it("doubles recovery only for the active part of a step", () => {
    const s = { ...newStamina(), fed: 0.75, left: 0 };
    stepStamina(s, TENAGA.kaki, false, false, 0.5);
    expect(s.left).toBeCloseTo(1 / TENAGA.kaki.rest);
    stepStamina(s, TENAGA.kaki, false, false, 0.5);
    expect(s.left).toBeCloseTo(1.75 / TENAGA.kaki.rest);
    expect(s.fed).toBe(0);
  });
});
