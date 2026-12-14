import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { wear } from "./cloth";
import type { Game } from "./engine";
import { weapons } from "./engine/weapons";
import { t } from "./i18n";
import { OUTFITS, OUTFIT_IDS } from "./outfit";
import { ITEMS, ITEM_IDS, SHOPS, buy, cleanWallet, defaultWallet } from "./trade";

const cast = () => {
  const m = new THREE.MeshStandardMaterial();
  m.userData.avg = { skin: [0.3, 0.1, 0.04], baju: [0.02, 0.02, 0.03], samping: [0.09, 0.01, 0.01], kepala: [0.06, 0.01, 0.01] };
  return m;
};
const figure = (m: THREE.Material) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), m), new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
  return g;
};
const look = (g: THREE.Object3D, i = 0) => (g.children[i] as THREE.Mesh).material;

describe("clothes", () => {
  it("every set but his own is sold somewhere, and has a name in both languages", () => {
    for (const o of OUTFIT_IDS) {
      for (const lang of ["ms", "en"] as const) for (const k of [`outfit.${o}`, `outfit.${o}.desc`]) expect(t(lang, k)).not.toBe(k);
      if (o === "pendekar") continue;
      const item = ITEM_IDS.find((id) => ITEMS[id].outfit === o)!;
      expect(Object.values(SHOPS).some((s) => s.sells.includes(item))).toBe(true);
    }
  });

  it("none is royal yellow", () => {
    for (const d of Object.values(OUTFITS)) {
      if (!d) continue;
      expect(d.gold).toBeUndefined();
      for (const c of [d.baju, d.samping, d.kepala]) {
        const { h, s } = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 });
        expect(h > 0.1 && h < 0.18 && s > 0.4).toBe(false);
      }
    }
  });

  it("is bought once, kept, and put on", () => {
    const r = buy({ ...defaultWallet(), pitis: 100 }, "kedai_deret", "baju_nila");
    if (!r.ok) throw new Error(r.why);
    expect(r.w).toMatchObject({ clothes: ["nila"], wear: "nila", pitis: 60, bag: {} });
    expect(buy(r.w, "kedai_deret", "baju_nila")).toEqual({ ok: false, why: "full" });
    expect(buy(defaultWallet(), "kedai_deret", "baju_nila")).toEqual({ ok: false, why: "poor" });
  });

  it("old saves load in his own clothes, and only owned sets are worn", () => {
    expect(cleanWallet({ pitis: 30, arms: ["tombak"], wield: "tombak" })).toMatchObject({ pitis: 30, wield: "tombak", clothes: [], wear: "pendekar" });
    expect(cleanWallet({ clothes: ["nila", "bogus", "pendekar", "nila"], wear: "nila" })).toMatchObject({ clothes: ["nila"], wear: "nila" });
    expect(cleanWallet({ clothes: [], wear: "sakhlat" }).wear).toBe("pendekar");
  });

  it("dresses one figure, not the others that share its material, and gives its own clothes back", () => {
    const m = cast();
    const a = figure(m);
    const b = figure(m);
    const face = look(a, 1);
    wear(a, OUTFITS.nila);
    expect(look(a)).not.toBe(m);
    expect(look(a, 1)).toBe(face);
    expect(look(b)).toBe(m);
    wear(a, OUTFITS.kapas);
    wear(a, null);
    expect(look(a)).toBe(m);
  });

  it("changes on foot and in the saddle, whether the models or the save come first, and saves it", () => {
    const m = cast();
    const onWallet = vi.fn();
    const game: Game = Object.assign(Object.create(weapons), { playerRig: null, saddleRig: null, cb: { onWallet }, fillDarts: vi.fn(), showArms: vi.fn() });
    game.setWallet({ ...defaultWallet(), clothes: ["nila"], wear: "nila" });
    Object.assign(game, { playerRig: { object: figure(m) }, saddleRig: { object: figure(m) } });
    game.showClothes();
    const rigs = [game.playerRig!, game.saddleRig!];
    for (const r of rigs) expect(look(r.object)).not.toBe(m);
    game.wearOutfit("sakhlat");
    expect(game.wallet.wear).toBe("nila");
    game.wearOutfit("pendekar");
    for (const r of rigs) expect(look(r.object)).toBe(m);
    expect(onWallet).toHaveBeenCalledWith(expect.objectContaining({ wear: "pendekar", clothes: ["nila"] }));
  });
});
