// solidSpans off the main thread, so the page does not freeze while the town loads. Where no worker can be had (or
// it breaks), the work is done here as before.
import { solidSpans } from "./solid";

export function makeSolver() {
  let worker: Worker | null = null;
  let next = 0;
  const waiting = new Map<number, { pos: Float32Array; done: (cells: Float32Array) => void }>();
  const giveUp = () => {
    worker?.terminate();
    worker = null;
    for (const w of waiting.values()) w.done(solidSpans(w.pos));
    waiting.clear();
  };
  try {
    if (typeof Worker !== "undefined") {
      worker = new Worker(new URL("./solid.worker.ts", import.meta.url));
      worker.onmessage = (e: MessageEvent<{ id: number; cells: Float32Array }>) => {
        waiting.get(e.data.id)?.done(e.data.cells);
        waiting.delete(e.data.id);
      };
      worker.onerror = (e) => {
        console.warn("[world] the solid-shape worker failed", e.message);
        giveUp();
      };
    }
  } catch (e) {
    console.warn("[world] no worker for solid shapes", e);
  }
  return {
    solve(pos: Float32Array): Promise<Float32Array> {
      if (!worker) return Promise.resolve(solidSpans(pos));
      const id = next++;
      return new Promise((done) => {
        waiting.set(id, { pos, done });
        worker!.postMessage({ id, pos });
      });
    },
    close() {
      worker?.terminate();
      worker = null;
    },
  };
}
