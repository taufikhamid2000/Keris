// Upload public/models/ (models, textures, clips.json, manifest.json) to the public Supabase Storage bucket the live
// game loads from. Usage: node scripts/upload-models.mjs
// Needs a Supabase personal access token in SUPABASE_ACCESS_TOKEN (or the "All Supabase" env var on this machine);
// the project's service key is fetched with it at run time and never written anywhere.
import fs from "node:fs";
import path from "node:path";
import { ROOT, writeManifest } from "./models-manifest.mjs";
import { pack } from "./pack.mjs";

const REF = "hmkjszolqnpcsoatrgcu";
const BUCKET = "keris-models";
const TYPES = {
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".f32": "application/octet-stream",
  ".fbx": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ktx2": "image/ktx2",
  ".json": "application/json",
};

const pat = process.env.SUPABASE_ACCESS_TOKEN || process.env["All Supabase"];
if (!pat) {
  console.error("Set SUPABASE_ACCESS_TOKEN to a Supabase personal access token.");
  process.exit(1);
}

writeManifest();
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (TYPES[path.extname(e.name).toLowerCase()]) files.push(p);
  }
})(ROOT);
if (files.length <= 1) {
  console.log("No model files under public/models. See docs/models.md.");
  process.exit(0);
}

const keys = await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, {
  headers: { Authorization: `Bearer ${pat}` },
}).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`api-keys: ${r.status}`))));
const service = keys.find((k) => k.name === "service_role")?.api_key;
if (!service) throw new Error("no service_role key on the project");

// the manifest goes last, so the game never sees files listed before they exist
files.sort((a, b) => (a.endsWith("manifest.json") ? 1 : b.endsWith("manifest.json") ? -1 : 0));
let failed = 0;
let sent = 0;
for (const f of files) {
  const key = path.relative(ROOT, f).split(path.sep).join("/");
  const body = fs.readFileSync(f);
  // the float files also go up packed, which is what the game asks for first
  const copies = key.endsWith(".f32") ? [[`${key}.sgz`, pack(body)], [key, body]] : [[key, body]];
  for (const [name, bytes] of copies) {
    sent++;
    const r = await fetch(`https://${REF}.supabase.co/storage/v1/object/${BUCKET}/${name}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${service}`,
        "Content-Type": TYPES[path.extname(f).toLowerCase()],
        "x-upsert": "true",
        "Cache-Control": name === "manifest.json" ? "max-age=60" : "max-age=3600",
      },
      body: bytes,
    });
    if (r.ok) console.log(`ok   ${name} (${(bytes.length / 1e6).toFixed(1)} MB)`);
    else {
      failed++;
      console.log(`FAIL ${name}: ${r.status} ${await r.text()}`);
    }
  }
}
console.log(`\n${sent - failed}/${sent} uploaded to https://${REF}.supabase.co/storage/v1/object/public/${BUCKET}/`);
process.exit(failed ? 1 : 0);
