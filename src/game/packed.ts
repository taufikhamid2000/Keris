// The terrain's number files are uploaded packed (scripts/upload-models.mjs): the four bytes of every float grouped
// by their place, then gzipped. Nothing is lost, and they come to under a third of the size.

/** put the grouped bytes back into floats */
export function unshuffle(buf: ArrayBuffer): ArrayBuffer {
  const from = new Uint8Array(buf);
  const to = new Uint8Array(from.length);
  const n = from.length >> 2;
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) to[i * 4 + k] = from[k * n + i];
  return to.buffer;
}
