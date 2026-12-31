import fs from "node:fs";
import { options, serve, visit } from "./open.mjs";

const { only, trace, out = "qa/sheet.jpg", profile = "deck" } = options();
const PLACES = [
  ["jetty", 0, 5.2, 0], ["kampung", -2, -44, 0.5], ["palace hall", -10.6, -139, 0], ["masjid", -36, -47, 1.57], ["upeh", -206, -91, 1.35],
  ["ship", -286, 4, 3.14], ["hilir", 410, -60, 0.6], ["muar", 1290, -172, 0], ["rice", 120, -560, 0.4], ["jungle", -62, -900, 0.2]
].filter(([n]) => !only || only.split(",").some((k) => n.includes(k)));
const TIMES = { day: 11, night: 22 }, site = await serve(), shots = {}, bad = [], from = Date.now();

const pose = async ([name, x, z, yaw], time) => {
  window.__stop = true;
  const h = window.__hero, part = (k) => h.parts.find((p) => p[k])?.[k], wait = (ms) => new Promise((f) => setTimeout(f, ms));
  const run = (n) => {
    for (let i = 0; i < n; i++) window.__tick(1 / 30, true);
  };
  const stand = () => {
    const y = [0.6, 1.5, 3, 6, 10, 16, 25, 40].map((y) => h.floor(x, z, y)).find(Number.isFinite) ?? 0;
    Object.assign(h, { x, z, yaw, pitch: -0.06, feet: name === "palace hall" ? h.floor(x, z, 10.5) : y, turned: yaw + Math.PI, heading: yaw + Math.PI, mode: null, stride: 0 });
  };
  part("cycle").set(time);
  h.mode = null;
  for (let i = 0; i < 40; i++) {
    Object.assign(h, { x: 0, z: 5.2, feet: 0 });
    run(1);
  }
  window.__world.away = x < -100 || x > 60 || z < -200 ? 1 : 0;
  stand();
  if (name === "ship") {
    const k = part("kapal");
    for (let i = 0; i < 300 && !k.ready; i++) run(1), await wait(40);
    k.take(h);
    h.yaw = yaw;
    run(20);
  } else {
    part("country").fill(x, z);
    if (Math.abs(x) > 100 || z < -200) await Promise.all(["towns", "wilds"].map((k) => part(k).rush()));
    for (let i = 0; i < 12; i++) run(4), await wait(40);
    stand();
    run(10);
  }
  window.__tick(1 / 60);
  window.__tick(1 / 60);
  return h.canvas.toDataURL("image/jpeg", 0.8);
};

async function round(when) {
  const { page, faults } = await visit(site, `?test&try&scale=.6&profile=${profile}`, { context: { viewport: { width: 1024, height: 576 } } });
  if (trace) console.log(when, "loaded", Date.now() - from);
  for (const p of PLACES) {
    shots[`${p[0]} ${when}`] = await page.evaluate(`(${pose})(${JSON.stringify(p)}, ${TIMES[when]})`).catch((e) => void bad.push(`${p[0]} ${when}: ${e.message.slice(0, 300)}`));
    if (trace) console.log(when, p[0], Date.now() - from);
  }
  bad.push(...faults.map((f) => `${when}: ${f}`));
  if (!only) shots[when === "day" ? "2026 study" : "2026 yard"] = await page.evaluate(async (yard) => {
    for (let i = 0; i < 300 && !window.__now; i++) await new Promise((f) => setTimeout(f, 100));
    const now = window.__now, h = window.__hero;
    h.mode = null;
    now.enter(true);
    now.set({ ...yard ? { x: 1, z: 14 } : { x: 0, z: 1 }, doors: [1, 1] });
    for (let i = 0; i < 20; i++) window.__tick(1 / 30, true);
    window.__tick(1 / 60);
    window.__tick(1 / 60);
    return h.canvas.toDataURL("image/jpeg", 0.8);
  }, when === "night").catch((e) => void bad.push(`2026: ${e.message.slice(0, 300)}`));
  await page.context().close();
}

await Promise.all(Object.keys(TIMES).map(round));
const names = [...PLACES.flatMap(([n]) => [`${n} day`, `${n} night`]), "2026 study", "2026 yard"].filter((n) => shots[n]);
const page = await site.browser.newPage({ viewport: { width: 1920, height: 100 } });
await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(4,480px);background:#000;font:13px sans-serif;color:#ffd}figure{margin:0;position:relative}img{width:480px;display:block}figcaption{position:absolute;left:4px;bottom:3px;background:#000a;padding:1px 5px}</style>` + names.map((n) => `<figure><img src="${shots[n]}"><figcaption>${n}</figcaption></figure>`).join(""));
fs.mkdirSync("qa", { recursive: true });
await page.screenshot({ path: out, fullPage: true, type: "jpeg", quality: 82 });
await site.close();
for (const b of [...new Set(bad)]) console.log("FAULT", b);
console.log(`${names.length} pictures in ${out}, ${Math.round((Date.now() - from) / 1000)}s. Look at them.`);
process.exitCode = bad.length ? 1 : 0;
