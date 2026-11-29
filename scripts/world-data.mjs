// Copy the open map's data (terrain, water, albedo, placements and asset GLBs) into public/models/world/, where the
// game loads it in development (and `npm run models:upload` sends it to the bucket with the rest of public/models).
// Usage: node scripts/world-data.mjs [sourceDir]   (default build/viewer_data, filled from the Blender scripts' output)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.resolve(process.argv[2] || path.join(root, "build/viewer_data"));
const dst = path.join(root, "public/models/world");
const KEEP = /\.(glb|f32|png|json)$/i;

if (!fs.existsSync(src)) {
  console.error(`No world data at ${src}. Run the Blender scripts (terrain.py, place_map.py and the asset scripts) first.`);
  process.exit(1);
}
fs.mkdirSync(dst, { recursive: true });
let n = 0;
let bytes = 0;
for (const f of fs.readdirSync(src)) {
  if (!KEEP.test(f) || f === "sawah.glb") continue;
  fs.copyFileSync(path.join(src, f), path.join(dst, f));
  n++;
  bytes += fs.statSync(path.join(dst, f)).size;
}
console.log(`Copied ${n} files (${(bytes / 1e6).toFixed(1)} MB) to ${path.relative(root, dst)}. Open /?level=melaka`);
