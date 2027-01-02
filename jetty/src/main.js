import * as THREE from "three";
import { buildScene, LAMPS, WORLD } from "./scene.js";
import { G, NL } from "./shading.js";
import { Post } from "./post.js";
import { Player } from "./player.js";
import { camera } from "./camera.js";
import { sound } from "./sound.js";
import { lean, outlook } from "./lean.js";
import { crowd, loadHero } from "./hero.js";
import { loadFolk } from "./folk.js";
import { loadParts } from "./parts.js";
import { upright } from "./wide.js";
import { picture } from "./picture.js";
import { P, settle } from "./profile.js";
import { hints } from "./hints.js";
import { loadMenu } from "./menu.js";
import { lettering } from "./text.js";
import { keeper, saved } from "./save.js";
import { pictures, progress } from "./load.js";
import { keep } from "./taste.js";
import { say } from "./words.js";
import { air } from "./hours.js";
import { wear } from "./blade.js";
import { dust } from "./dust.js";
import { fresh, loadNow, portraits } from "./now.js";
const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d, still = Q.has("still"), test = still || Q.has("test"), $ = (i) => document.getElementById(i);
const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false });
r.setPixelRatio(1);
r.autoClear = false;
r.toneMapping = THREE.NoToneMapping;
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;
r.shadowMap.autoUpdate = false;
r.info.autoReset = false;
document.body.prepend(r.domElement);
const gl = r.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"), gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
settle(gpu, Q.get("profile"));
const cam = new THREE.PerspectiveCamera(num("fov", 48), 1, 0.1, 220);
cam.position.set(num("cx", 0.4), num("cy", 1.55), num("cz", 3.2));
cam.lookAt(num("tx", 0.22), num("ty", 1.42), -8);
progress((part) => {
  const fill = $("fill");
  if (!fill) return;
  fill.style.transform = `scaleX(${part * 0.8})`;
  if (part < 1) return;
  $("say").textContent = say("Lighting the lamps");
  fill.style.transition = "transform 4s cubic-bezier(.2,.6,.4,1)";
  fill.style.transform = "scaleX(.98)";
});
const post = new Post(r), building = buildScene(r, (...a) => post.warm(...a)), coming = still ? null : loadHero(r).then((m) => {
  post.meet(m.group);
  return m;
});
const [S, man, folk] = await Promise.all([building, coming, still ? null : loadFolk(r, WORLD)]);
const parts = still ? [] : await loadParts({ renderer: r, S, world: WORLD, folk });
post.noPre = [...S.noPre, ...man?.see ?? [], ...folk?.see ?? [], ...parts.flatMap((p) => p.see ?? [])];
for (const g of [...folk?.groups ?? [], ...parts.flatMap((p) => p.groups ?? [])]) S.scene.add(g);
if (man) {
  S.scene.add(man.group);
  for (const o of man.meshes) o.castShadow = false;
  man.belt = wear(man);
}
post.pComp.material.uniforms.uDbg.value = num("dbg", 0);
if (Q.has("exp")) post.pTone.material.uniforms.uExp.value = num("exp");
const hero = still ? null : new Player(WORLD, r.domElement, man), view = hero && camera(hero), hear = hero && sound(hero);
if (!still) S.post = post, S.dust = dust(S, S.scene);
const thin = still ? null : lean(crowd, post, S.ropes, S.wood, S.far = outlook([...S.scene.children].filter((o) => !o.isLight && o !== man.group && !o.userData.own), [S.ropes, ...S.wood], [S.hideInDeck, S.hideInWater]));
S.thin = thin;
if (hero) hero.parts = parts;
const sitter = (who, look, drop) => ({ m: folk?.list.find((p) => p.m.dir === who)?.m, look, drop }), house = () => loadNow({ r, S, man, post, hero, folk, faces: portraits(r, S, [{ list: [sitter("awang", 0.3), sitter("budin", -0.25)], tone: [1.05, 0.86, 0.66], wide: true }, { list: [sitter("rempah", -0.3)], tone: [1, 0.9, 0.74] }]) });
const last1511 = hero && !Q.has("now") && (!test || Q.has("save")) ? saved() : null, first = hero && (Q.has("now") || !test && fresh() && !last1511);
const visiting = last1511?.more?.opening?.visit?.active;
let now = first || visiting ? await house() : null;
let scale = num("scale", 1);
const auto = !Q.has("scale") && !still;
function size() {
  const w = Math.max(2, Math.round(innerWidth * scale)), h = Math.max(2, Math.round(innerHeight * scale));
  r.setSize(w, h, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  post.setSize(w, h);
  S.deckMirror.setSize(Math.floor(w * P.deck), Math.floor(h * P.deck));
  S.waterMirror.setSize(Math.round(w * P.water), Math.round(h * P.water));
}
size();
addEventListener("resize", size);
let rank = [];
function lamps(t) {
  if (rank.length !== LAMPS.length) rank = LAMPS.map((_, i) => i);
  const P = G.uFogP.value;
  for (const l of LAMPS) {
    l.d = l.p.distanceTo(cam.position);
    const tau = l.d * l.d / (l.d + 6) * (P.x + P.y * 0.3);
    l.k = l.glow * 0.04 * l.d / (l.d + 5) * Math.exp(-tau * 0.8);
  }
  rank.sort((a, b) => LAMPS[b].k - LAMPS[a].k);
  rank.forEach((n, i) => {
    const l = LAMPS[n], f = 0.93 + 0.07 * Math.sin(t * 7.3 + n * 2.1) * Math.sin(t * 4.1 + n), k = l.k * f * air.lamp;
    if (i < NL) {
      G.uLP.value[i].set(l.p.x, l.p.y, l.p.z, 0.045);
      G.uLC.value[i].set(k, 0.5 * k, 0.17 * k);
    }
    if (l.light) l.light.intensity = l.power * f * air.lamp;
  });
}
let primed = false, turn = 0, save = null;
const off = new Set((Q.get("off") || "").split(","));
window.__off = off;
function frame(t) {
  G.uTime.value = t;
  G.uFogCamY.value = cam.position.y;
  cam.updateMatrixWorld();
  lamps(t);
  r.info.reset();
  if (primed && man?.group.visible && !off.has("heroshadow")) (man.as ?? man).shade(S.scene, LAMPS);
  G.uLite.value = 1;
  G.uReflOn.value = 0;
  if (r.shadowMap.needsUpdate) thin?.whole();
  else thin?.mirror(cam);
  const both = still || !primed || off.has("turns");
  turn ^= 1;
  if (!off.has("water") && (both || turn)) S.waterMirror.render(r, S.scene, cam, S.hideInWater);
  G.uReflOn.value = 1;
  if (!off.has("deck") && (both || !turn)) S.deckMirror.render(r, S.scene, cam, S.hideInDeck);
  G.uLite.value = 0;
  thin?.view(cam);
  if (primed) S.cull(cam, cam.projectionMatrix, 45);
  post.off = off;
  post.render(S.scene, cam);
}
const t0 = num("t", 12);
let clock = t0;
let snapped = -99;
function keepShot() {
  snapped = clock;
  WORLD.snap = false;
  const c = document.createElement("canvas"), from = r.domElement, k = Math.min(1, 1100 / from.width);
  c.width = Math.round(from.width * k);
  c.height = Math.round(from.height * k);
  c.getContext("2d").drawImage(from, 0, 0, c.width, c.height);
  c.toBlob((b) => {
    const f = new FileReader();
    f.onload = () => keep("shot", f.result);
    b && f.readAsDataURL(b);
  }, "image/jpeg", 0.62);
}
function tick(dt, quiet) {
  G.uTime.value = clock += dt;
  if (now?.on) {
    now.step(dt);
    hear(dt);
  }
  if (now?.on) {
    hero.ui.draw();
    now.look(cam, dt);
    return quiet || now.draw(clock);
  }
  if (hero) {
    dt *= hero.slow ?? 1;
    hero.step(dt);
    hero.pose(dt);
    view(cam, dt);
    hero.offer = null;
    for (const p of parts) p.update?.(hero, cam, dt);
    folk.update(hero, cam, dt);
    hero.ui.draw();
    S.dust.step(dt);
    hear(dt);
    now?.wakeUp(cam, dt);
    now?.tick(dt);
    save?.step(dt);
  }
  if (!quiet) {
    frame(clock);
    if (WORLD.snap && clock - snapped > 45 && !WORLD.halt && !hero.away) keepShot();
    S.drawnOver?.();
  }
}
if (hero) {
  hero.me.body.visible = false;
  hero.pose(0);
  view(cam, 0);
}
{
  const known = r.info.programs.length;
  post.compile(S.scene);
  await Promise.all([S.drawn.then(() => pictures(r)), post.ready()]);
  window.__late = r.info.programs.length - known;
  const keep = [S.deckMirror.onCull, S.waterMirror.onCull];
  S.deckMirror.onCull = S.waterMirror.onCull = null;
  r.shadowMap.needsUpdate = true;
  frame(t0);
  primed = true;
  [S.deckMirror.onCull, S.waterMirror.onCull] = keep;
  tick(0);
  if (hero) {
    save = keeper({ hero, world: WORLD, off: test && !Q.has("save") });
    hero.saveRace = save.save;
  }
  if (last1511) try {
    const { x, z } = last1511, part = (k) => parts.find((p) => p[k])?.[k];
    if (part("country") && (x < -46 || x > 34 || z < -146 || last1511.time > 8 && last1511.time < 19)) {
      part("country").fill(x, z);
      await part("towns")?.rush();
    }
    save.restore(last1511);
    for (let i = 0; i < 3; i++) tick(0);
  } catch (e) {
    console.error(e);
  }
  if (first) now.enter(true), tick(0);
  else if (visiting) now.enter(false), tick(0);
  gl.finish();
}
if (test) window.__info = JSON.stringify({ gpu, profile: P.name, calls: r.info.render.calls, tris: r.info.render.triangles, tex: r.info.memory.textures });
if (test) Object.assign(window, {
  __gpu: async (n = 15) => {
    window.__stop = true;
    const e = gl.getExtension("EXT_disjoint_timer_query_webgl2"), out = [];
    let c = 0;
    for (let i = 0; i < n; i++) {
      const q = gl.createQuery(), a = performance.now();
      gl.beginQuery(e.TIME_ELAPSED_EXT, q);
      tick(0.016);
      gl.endQuery(e.TIME_ELAPSED_EXT);
      c += performance.now() - a;
      let k = 0;
      do {
        await new Promise((s) => setTimeout(s, 1));
      } while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && k++ < 400);
      out.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    }
    out.sort((a, b) => a - b);
    return { gpuMs: +out[out.length >> 1].toFixed(1), jsMs: +(c / n).toFixed(1), Mtris: +(r.info.render.triangles / 1e6).toFixed(2), calls: r.info.render.calls };
  },
  __scale: (s) => {
    scale = s;
    size();
  },
  __S: S,
  __now: now,
  __tick: tick,
  __cost: () => ({ calls: r.info.render.calls, tris: r.info.render.triangles }),
  __hero: hero,
  __world: WORLD,
  __cam: cam,
  __view: view,
  __hear: hear,
  __save: save,
  __pose2: () => frame(clock),
  __pose: (x, z, yaw = 0, pitch = -0.035) => {
    Object.assign(hero, { x, z, yaw, pitch, turned: yaw + Math.PI, heading: yaw + Math.PI, feet: hero.floor(x, z), stride: 0 });
    window.__stop = true;
    hero.pose(0);
    view(cam, 0);
    frame(clock);
  },
  __bench: (sec) => new Promise((res) => {
    window.__stop = true;
    let n = 0, s = performance.now(), last2 = s;
    const d = [];
    const f = (now) => {
      if (n) d.push(now - last2);
      last2 = now;
      n++;
      if (still) frame(t0 + (now - s) / 1e3);
      else tick(Math.min(0.075, d.length ? d[d.length - 1] / 1e3 : 0));
      if (now - s < sec * 1e3) requestAnimationFrame(f);
      else {
        const sum = d.reduce((a, b) => a + b, 0);
        d.sort((a, b) => a - b);
        window.__stop = false;
        if (!still) requestAnimationFrame(loop);
        res({ frames: d.length, fps: +(1e3 * d.length / sum).toFixed(1), medianMs: +d[d.length >> 1].toFixed(2), p95Ms: +d[Math.floor(d.length * 0.95)].toFixed(2), size: [r.domElement.width, r.domElement.height], gpu });
      }
    };
    requestAnimationFrame(f);
  })
});
let last = 0, acc = 0, cnt = 0;
const pic = auto ? picture(gl, (to) => {
  scale = to;
  size();
}) : null;
const tapped = document.body.dataset.tapped || sessionStorage.getItem("keris-play");
sessionStorage.removeItem("keris-play");
const tips = hero && !test ? hints(hero) : null, menu = hero ? loadMenu({ hero, world: WORLD, pic, keeper: save, hints: tips, redraw: () => tick(0), shot: () => !now?.on && clock - snapped > 15 && (frame(clock), keepShot()), stage: (on) => {
  if (now?.on) return now.title(on), true;
  document.body.classList.toggle("drift", on);
  if (on) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.17, 0, innerWidth, innerHeight), cam.updateProjectionMatrix(), tick(0);
  else cam.clearViewOffset(), cam.updateProjectionMatrix();
  return false;
} }) : null;
function loop(now) {
  if (window.__stop) return;
  requestAnimationFrame(loop);
  if (WORLD.paper || WORLD.halt && !WORLD.live || upright()) return void (last = 0);
  const ms = last ? now - last : 16;
  last = now;
  const ask = pic?.start(ms);
  tick(Math.min(0.075, ms / 1e3));
  now?.covered || tips?.step(Math.min(0.075, ms / 1e3));
  if (ask) pic.end();
  if (ms < 400) {
    acc += ms;
    cnt++;
  }
  if (acc > 900) {
    const avg = acc / cnt;
    if ($("fps")) $("fps").textContent = Math.round(1e3 / avg) + " fps  " + r.domElement.width + "×" + r.domElement.height;
    acc = cnt = 0;
  }
}
addEventListener("keydown", (e) => {
  if (e.code === "KeyU") document.body.classList.toggle("clean");
  if (e.code === "KeyP") $("fps").classList.toggle("on");
});
if (!still) {
  const veil = $("load");
  if (test) veil?.remove();
  else if (veil) requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add("gone"))), setTimeout(() => veil.remove(), 900);
  $("tools").hidden = !auto;
  document.body.classList.add("play");
  if (!test && !tapped) menu.open(true);
  requestAnimationFrame(loop);
  if (hero && !now) setTimeout(async () => {
    const home = await house();
    await pictures(r);
    window.__now = now = home;
    lettering();
  }, 2500);
} else {
  $("load")?.remove();
}
window.__ready = true;
