let holder = null;

export function claim(release) {
  if (holder !== release) holder?.();
  holder = release;
}
export function yieldUp(release) {
  if (holder === release) holder = null;
}
