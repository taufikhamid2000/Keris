// Upload public/models/ (models, textures, clips.json, manifest.json) to the public Supabase Storage bucket the live
// game loads from. Usage: node scripts/upload-models.mjs
// Needs a Supabase personal access token in SUPABASE_ACCESS_TOKEN (or the "All Supabase" env var on this machine);
// the project's service key is fetched with it at run time and never written anywhere.
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { ROOT, TYPES, writeManifest } from "./models-manifest.mjs";
import { pack } from "./pack.mjs";

const REF = "hmkjszolqnpcsoatrgcu";
const BUCKET = "keris-models";

function entries(manifest) {
  const folders = manifest?.folders;
  if (!folders || typeof folders !== "object" || Array.isArray(folders)) throw Error("Invalid manifest folders");
  const paths = [];
  for (const [folder, files] of Object.entries(folders)) {
    if (!folder || !Array.isArray(files)) throw Error("Invalid manifest folder");
    for (const file of files) {
      if (typeof file !== "string" || !file) throw Error("Invalid manifest file");
      paths.push(folder + "/" + file);
    }
  }
  return paths;
}

export async function publishModels({ manifest, files, readLive, send, only, allowRemovals = false }) {
  let live;
  try {
    const response = await readLive();
    if (!response.ok) throw Error("HTTP " + response.status);
    live = entries(await response.json());
  } catch {
    throw Error("Cannot read the live manifest. Nothing uploaded.");
  }
  const next = new Set(entries(manifest));
  const missing = live.filter(name => !next.has(name));
  if (missing.length && !allowRemovals) {
    throw Error("Live entries missing locally. Nothing uploaded. Inspect before using --allow-removals:\n" + missing.join("\n"));
  }

  const selected = only && new Set(only.map(name => name.replaceAll("\\", "/")));
  if (selected) {
    if (!selected.size) throw Error("Provide at least one model path after --only.");
    for (const name of selected) {
      if (!next.has(name)) throw Error("Unknown model entry: " + name);
    }
    const previous = new Set(live);
    for (const name of next) {
      if (!previous.has(name) && !selected.has(name)) throw Error("Include new entry with --only: " + name);
    }
  }

  const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + "\n");
  async function upload(name, data) {
    let response;
    try {
      response = await send(name, data);
    } catch {
      throw Error(name + " failed before storage confirmed the request");
    }
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const reason = body?.message ?? body?.error ?? response.statusText;
      const safe = typeof reason === "string" && !/bearer|token|secret|key|[a-z0-9_-]{32}/i.test(reason)
        ? reason.replace(/[\r\n]/g, " ").slice(0, 200) : "";
      throw Error(name + " failed (HTTP " + response.status + ")" + (safe ? ": " + safe : ""));
    }
  }

  try {
    const pending = new Set(selected);
    for (const [name, data] of files) {
      if (selected && !selected.has(name.replace(/\.f32\.sgz$/, ".f32"))) continue;
      await upload(name, data);
      pending.delete(name);
    }
    if (pending.size) throw Error("Missing selected files: " + [...pending].join(", "));
  } catch (error) {
    throw Error(error.message + ". Previous live manifest kept.");
  }
  try {
    await upload("manifest.json", bytes);
  } catch (error) {
    throw Error(error.message + ". Asset sends finished. Check the live manifest before retrying.");
  }
}

function* modelFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) {
      yield* modelFiles(file);
      continue;
    }
    const name = path.relative(ROOT, file).split(path.sep).join("/");
    if (name === "manifest.json" || !TYPES[path.extname(name).toLowerCase()]) continue;
    const data = fs.readFileSync(file);
    if (name.endsWith(".f32")) yield [name + ".sgz", pack(data)];
    yield [name, data];
  }
}

async function main() {
  const args = process.argv.slice(2);
  const allowRemovals = args.includes("--allow-removals");
  const paths = args.filter(arg => arg !== "--allow-removals");
  if (paths.length && (paths.shift() !== "--only" || !paths.length || paths.some(p => p.startsWith("--"))))
    throw Error("Usage: models:upload [--allow-removals] [--only folder/file ...]");
  const pat = process.env.SUPABASE_ACCESS_TOKEN || process.env["All Supabase"];
  if (!pat) {
    console.error("Set SUPABASE_ACCESS_TOKEN to a Supabase personal access token.");
    process.exit(1);
  }

  const keys = await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, {
    headers: { Authorization: `Bearer ${pat}` },
  }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`api-keys: ${r.status}`))));
  const service = keys.find((k) => k.name === "service_role")?.api_key;
  if (!service) throw new Error("no service_role key on the project");

  const storage = `https://${REF}.supabase.co/storage/v1/object`;
  const headers = { Authorization: `Bearer ${service}` };
  await publishModels({
    manifest: writeManifest(),
    files: modelFiles(ROOT),
    allowRemovals,
    only: paths.length ? paths : undefined,
    readLive: () => fetch(`${storage}/${BUCKET}/manifest.json`, { headers, cache: "no-store" }),
    async send(name, body) {
      const url = storage + "/" + BUCKET + "/" + name.split("/").map(encodeURIComponent).join("/");
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": TYPES[path.extname(name.replace(/\.f32\.sgz$/, ".f32")).toLowerCase()],
          "x-upsert": "true",
          "Cache-Control": name === "manifest.json" ? "max-age=60" : "max-age=3600",
        },
        body,
      });
      if (response.ok) console.log(`ok   ${name} (${(body.length / 1e6).toFixed(1)} MB)`);
      return response;
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
