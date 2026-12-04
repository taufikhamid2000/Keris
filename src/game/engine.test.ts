import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Game } from "./engine";

describe("the engine's systems", () => {
  const files = readdirSync(`${__dirname}/engine`).filter((f) => f.endsWith(".ts") && !/^(index|types|shared)\.ts$|\.test\.ts$/.test(f));

  it("all load, each method is added to Game, and no two files share a name", async () => {
    const seen = new Map<string, string>();
    for (const f of files) {
      const name = f.slice(0, -3);
      const methods = (await import(`./engine/${name}.ts`))[name] as Record<string, unknown>;
      for (const [m, fn] of Object.entries(methods)) {
        expect(seen.get(m), `${m} is in both ${seen.get(m)} and ${name}`).toBeUndefined();
        seen.set(m, name);
        expect((Game.prototype as unknown as Record<string, unknown>)[m], `${name}.${m} is not on Game`).toBe(fn);
      }
    }
    expect(seen.size).toBeGreaterThan(200);
  });
});
