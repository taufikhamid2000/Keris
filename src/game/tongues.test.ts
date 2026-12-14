import { describe, expect, it } from "vitest";
import type { Game } from "./engine";
import { talk } from "./engine/talk";
import { KEEPERS } from "./folk";
import { trMsg } from "./hudMsg";
import { DICTS } from "./i18n";
import { SHOPS } from "./trade";

/** what the keeper of this shop says as the player comes up, by day (the open map's clock starts in the morning) or by night */
function hello(asset: string, chatN: number, over: object = {}): string {
  const g = {
    ...talk, canTalk: () => true, talkTarget: () => ({ x: 0, z: 1, house: 3, asset }), talkStreet: () => false, taleWith: () => null, taleHello: () => null, jobTalk: () => null, knownAs: () => null,
    tauntedShops: new Set(), greetedShops: new Set(), boat: null, p: { x: 0, z: 0, yaw: 0 }, dayT: 0, chat: null, chatN, hudTimer: 0, ...over,
  } as unknown as Game;
  g.tryTalk();
  return g.chat!.line[0];
}

describe("the foreign merchants' greetings", () => {
  const opening: Record<string, RegExp> = { cina: /Lai che/, gujerat: /Aavo|Padharo/ };

  it("open in the keeper's own tongue, the same whatever language the game is in, and go on in the player's", () => {
    for (const [asset, who] of Object.entries(KEEPERS)) {
      expect(SHOPS[asset], asset).toBeDefined();
      const said = [0, 1].map((n) => hello(asset, n));
      expect(said[0]).not.toBe(said[1]);
      for (const m of said) {
        const [ms, en] = [trMsg("ms", m), trMsg("en", m)];
        expect(ms).toMatch(opening[who]);
        expect(en.match(opening[who])![0]).toBe(ms.match(opening[who])![0]);
        expect(ms).not.toBe(en);
      }
    }
  });

  it("are the foreign merchants' alone, and one the player knows by name keeps their own hello", () => {
    expect(hello("kedai_kecil", 0)).toBe("§chat.hello.shop");
    expect(hello("kedai_deret", 0, { knownAs: () => "melur", helloOf: () => "kenalan.melur.hello" })).toBe("§kenalan.melur.hello");
  });

  it("every piece of news has its words", () => {
    const told = new Set<string>();
    for (let n = 0; n < 24; n++) {
      const g = { ...talk, chat: { who: null, kind: "folk", opts: ["news"], sel: 0, line: [] }, chatN: n, knownAs: () => null, p: {} } as unknown as Game;
      g.pickChat(0);
      told.add(g.chat!.line[0].slice(1));
    }
    const written = Object.keys(DICTS.ms).filter((k) => k.startsWith("chat.news."));
    expect([...told].sort()).toEqual(written.sort());
  });
});
