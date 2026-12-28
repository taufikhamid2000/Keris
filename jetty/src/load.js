import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
const DIR = "assets/v1/", files = new Map(), waiting = [], whole = FILES.reduce((a, [, n]) => a + n, 0);
let done = 0, tell = () => null;
const grab = async (name, mark, tries = 4) => {
  const image = name.endsWith(".webp");
  try {
    const r = await fetch(`${DIR}${name}?${mark}${tries < 4 ? "-" + Date.now() : ""}`, { priority: image ? "low" : "high" });
    if (!r.ok || r.headers.get("content-type")?.includes("text/html")) throw new Error(r.status + " wrong file for " + name);
    return await (image ? r.blob() : r.arrayBuffer());
  } catch (e) {
    if (tries < 2) throw e;
    await new Promise((f) => setTimeout(f, 700));
    return grab(name, mark, tries - 1);
  }
};
for (const [name, size, mark] of FILES) {
  const p = grab(name, mark).then((b) => {
    done += size;
    tell(done / whole);
    return b;
  });
  p.catch(() => null);
  files.set(name, p);
}
export const file = (name) => files.get(name) ?? Promise.reject(new Error("not in the list: " + name));
export const unzip = async (b) => {
  const h = new Uint8Array(b, 0, 2);
  if (h[0] !== 31 || h[1] !== 139) return b;
  const z = new DecompressionStream("gzip"), w = z.writable.getWriter();
  w.write(b);
  w.close();
  return new Response(z.readable).arrayBuffer();
};
const agent = navigator.userAgent, oldSafari = /^((?!chrome|android).)*safari/i.test(agent) && +(agent.match(/Version\/(\d+)/)?.[1] ?? 99) < 17;
const decode = async (b, flip) => {
  if (typeof createImageBitmap === "function" && !oldSafari) return createImageBitmap(b, { imageOrientation: flip ? "flipY" : "from-image", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const i = new Image();
  i.src = URL.createObjectURL(b);
  await i.decode();
  return i;
};
export const photo = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status + " for " + url);
  const t = new THREE.Texture(await decode(await r.blob(), false));
  t.flipY = false;
  t.needsUpdate = true;
  return t;
};
export const picture = (name, flip) => {
  const t = new THREE.Texture(), p = file(name).then((b) => decode(b, flip));
  p.catch(() => null);
  t.flipY = flip;
  t.anisotropy = 8;
  waiting.push([t, p]);
  return t;
};
const manager = new THREE.LoadingManager();
manager.addHandler(/\.webp$/, { load: (url, ok) => ok(picture(url.slice(DIR.length), false)) });
export const pause = () => new Promise((f) => setTimeout(f));
export const progress = (f) => {
  tell = f;
  f(done / whole);
};
export const surface = (id, map, srgb) => {
  const t = picture(`textures/${id}/${map}.webp`, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const model = async (id) => {
  const at = `models/${id}/`, [words, bin] = await Promise.all([file(at + id + ".gltf"), file(at + id + ".bin.gz").then(unzip)]);
  const L = new GLTFLoader(manager).register((parser) => ({
    name: "ready",
    loadBufferView: async (i) => {
      const { byteOffset = 0, byteLength } = parser.json.bufferViews[i];
      return bin.slice(byteOffset, byteOffset + byteLength);
    }
  }));
  return (await L.parseAsync(new TextDecoder().decode(words), DIR + at)).scene;
};
export const light = async (id) => {
  const { data, width, height, type } = new HDRLoader().parse(await unzip(await file(`hdri/${id}.hdr.gz`)));
  const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, type);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.flipY = true;
  return t;
};
export const pictures = async (renderer) => {
  while (waiting.length) {
    await Promise.all(waiting.splice(0).map(async ([t, p]) => {
      t.image = await p;
      t.needsUpdate = true;
      renderer.initTexture(t);
    }));
  }
};
