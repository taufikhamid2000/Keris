import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

test("plain materials opt out of the game's fog, which they cannot compile", () => {
  const dir = new URL("../../jetty/src/", import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    for (const [i, line] of readFileSync(new URL(f, dir), "utf8").split("\n").entries()) {
      if (line.includes("new THREE.MeshBasicMaterial(")) assert.match(line, /fog: false/, `${f}:${i + 1}`);
    }
  }
});
