import fs from "node:fs";
import { options, serve, visit } from "./open.mjs";

const { at = "", time = 12, out = "qa/look.jpg" } = options(), views = at.split(";").filter(Boolean).map((v) => v.split(",").map((s, i) => i ? +s : s));
if (!views.length) throw new Error("Use --at=name,camera x,y,z,target x,y,z;next");
const site = await serve(), { page, faults } = await visit(site, "?test&try&scale=.6&profile=deck", { context: { viewport: { width: 1024, height: 576 } } });
const shots = await page.evaluate(async ({ views, times }) => {
  window.__stop = true;
  const h = window.__hero, cam = window.__cam, part = (k) => h.parts.find((p) => p[k])?.[k], all = [], wait = (ms) => new Promise((f) => setTimeout(f, ms));
  h.step = h.pose = () => 0;
  for (const time of times) {
    part("cycle").set(time);
    for (const [name, x, y, z, a, b, c] of views) {
      const away = Math.hypot(x - a, z - c), k = Math.min(1, 3 / away);
      Object.assign(h, { mode: null, x: x + (a - x) * k, z: z + (c - z) * k, yaw: Math.atan2(x - a, z - c), pitch: Math.atan2(b - y, away), feet: y - 1.5 });
      h.hero.group.visible = false;
      part("country").fill(x, z);
      await Promise.all(["towns", "wilds"].map((k) => part(k).rush()));
      const lift = h.parts.find((p) => p.cycle), was = lift.update;
      lift.update = (who, eye, dt) => {
        eye.position.set(x, y, z);
        eye.lookAt(a, b, c);
        eye.updateMatrixWorld();
        was.call(lift, who, eye, dt);
      };
      for (let i = 0; i < 12; i++) window.__tick(1 / 30, true), await wait(25);
      window.__tick(1 / 60);
      window.__tick(1 / 60);
      all.push([`${name} ${time}:00`, h.canvas.toDataURL("image/jpeg", 0.82)]);
      lift.update = was;
    }
  }
  return all;
}, { views, times: String(time).split(",").map(Number) });
const sheet = await site.browser.newPage({ viewport: { width: 1400, height: 100 } });
await sheet.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(2,700px)}figure{margin:0;position:relative}img{width:700px;display:block}figcaption{position:absolute;left:4px;bottom:3px;background:#000a;color:#ffd;font:14px sans-serif;padding:2px 5px}</style>` + shots.map(([n, u]) => `<figure><img src="${u}"><figcaption>${n}</figcaption></figure>`).join(""));
fs.mkdirSync("qa", { recursive: true });
await sheet.screenshot({ path: out, fullPage: true, type: "jpeg", quality: 82 });
await site.close();
for (const f of faults) console.log("FAULT", f);
console.log(shots.length + " pictures in " + out);
