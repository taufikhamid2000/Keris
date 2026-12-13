/** Distance to a tile's bounding circle. Reject distant tiles before taking a square root. */
export function drawDistance(dx: number, dz: number, radius: number, limit: number): number {
  const outer = radius + limit;
  const squared = dx * dx + dz * dz;
  if (limit <= 0 || squared >= outer * outer) return Infinity;
  return Math.max(0, Math.sqrt(squared) - radius);
}
