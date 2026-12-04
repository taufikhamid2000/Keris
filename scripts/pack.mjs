// How a file of 32-bit floats is packed for upload (undone by src/game/packed.ts): bytes grouped by place, gzipped.
import { gzipSync } from "node:zlib";

/** @param {Buffer} body a whole number of floats */
export function pack(body) {
  const n = body.length >> 2;
  const out = Buffer.alloc(body.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) out[k * n + i] = body[i * 4 + k];
  return gzipSync(out, { level: 9 });
}
