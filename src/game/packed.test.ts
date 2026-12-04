import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { pack } from "../../scripts/pack.mjs";
import { unshuffle } from "./packed";

describe("packed terrain files", () => {
  it("come back exactly as they were", () => {
    const floats = new Float32Array([0, 1.5, -3.25, 1234.5678, -0.0001, NaN]);
    const body = Buffer.from(floats.buffer);
    const raw = gunzipSync(pack(body));
    const back = unshuffle(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);
    expect(Buffer.from(back).equals(body)).toBe(true);
  });
});
