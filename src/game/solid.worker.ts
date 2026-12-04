import { solidSpans } from "./solid";

const me = self as unknown as { onmessage: (e: MessageEvent<{ id: number; pos: Float32Array }>) => void; postMessage: (m: unknown, move: ArrayBuffer[]) => void };

me.onmessage = (e) => {
  const cells = solidSpans(e.data.pos);
  me.postMessage({ id: e.data.id, cells }, [cells.buffer as ArrayBuffer]);
};
