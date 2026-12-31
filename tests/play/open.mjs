import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const dist = new URL("../../dist/", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".webmanifest": "application/json" };

function playwright() {
  for (const at of [import.meta.url, path.join(execSync("npm root -g").toString().trim(), "x")]) try {
    return createRequire(at)("playwright");
  } catch {}
  throw new Error("Playwright for Node is needed: npm i -g playwright");
}

export const options = (given) => Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v = "1"]) => [k, v]).concat(given ?? []));

export async function serve() {
  if (!fs.existsSync(dist + "index.html")) throw new Error("Run npm run build first.");
  const server = http.createServer((q, s) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (f.endsWith("/")) f += "index.html";
    if (!f.startsWith(dist) || !fs.existsSync(f)) return s.writeHead(404).end();
    s.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" });
    fs.createReadStream(f).pipe(s);
  });
  await new Promise((f) => server.listen(0, "127.0.0.1", f));
  const browser = await playwright().chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  return { browser, url: `http://127.0.0.1:${server.address().port}/`, async close() {
    await browser.close();
    server.close();
  } };
}

export async function visit({ browser, url }, query, { context = {}, before, keep = {} } = {}) {
  const c = await browser.newContext(context), page = await c.newPage(), faults = [];
  page.on("pageerror", (e) => faults.push("page error: " + (e.stack ?? e.message).split("\n").slice(0, 4).join(" < ")));
  page.on("console", (m) => m.type() === "error" && faults.push("console: " + m.text().replace(/\s+/g, " ").slice(0, 700)));
  page.on("crash", () => faults.push("the page crashed"));
  await page.addInitScript((keep) => {
    if (!sessionStorage.getItem("bot")) for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
    sessionStorage.setItem("bot", "1");
  }, keep);
  if (before) await page.addInitScript(before);
  await page.goto(url + query);
  await page.waitForFunction("window.__ready", null, { timeout: 240000 });
  return { page, faults };
}
