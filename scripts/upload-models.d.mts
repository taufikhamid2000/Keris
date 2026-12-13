export function publishModels(options: {
  manifest: { folders: Record<string, string[]> };
  files: Iterable<[string, Buffer]>;
  readLive: () => Promise<Response>;
  send: (name: string, body: Buffer) => Promise<Response>;
  allowRemovals?: boolean;
}): Promise<void>;
