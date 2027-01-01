import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {JSDOM} from 'jsdom'

const jetty = new URL('../../jetty/', import.meta.url), assets = new URL('assets/v1/', jetty)
const {window} = new JSDOM(readFileSync(new URL('index.html', jetty)), {url:'http://keris.test/'})
const {document} = window, later = setTimeout
Object.defineProperty(globalThis, 'navigator', {configurable:true, value:window.navigator})
Object.assign(globalThis, {
  window, document, localStorage:window.localStorage, innerWidth:844, innerHeight:390, matchMedia:() => ({matches:false}), getComputedStyle:window.getComputedStyle.bind(window),
  addEventListener:window.addEventListener.bind(window), requestAnimationFrame:() => 0,
  createImageBitmap:async () => ({width:1, height:1, close() {}}),
  setTimeout:(f, ms, ...a) => { const id = later(f, ms, ...a); if (ms > 1000) id.unref(); return id },
  FILES:readdirSync(assets, {recursive:true}).filter(f => /^(hero|people)\/.*\.(gz|json|webp)$/.test(f)).map(f => [f, 1, '']),
  fetch:async url => {
    const at = new URL(url.split('?')[0], jetty)
    if (!existsSync(at)) return new Response('', {status:404})
    const b = readFileSync(at)
    return new Response(b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b)
  },
})
let n = 1
export const seed = to => n = to
Math.random = () => (n = n * 16807 % 2147483647) / 2147483647

const THREE = await import('three')
const {loadHero} = await import('../../jetty/src/hero.js')
const {Player} = await import('../../jetty/src/player.js')
const renderer = {getRenderTarget:() => null, setRenderTarget() {}, compileAsync:async () => {}, initTexture() {}}
const man = await loadHero(renderer)

export async function field(load, {x = 0, z = 0, y = 0, boxes = [], also = []} = {}) {
  const ground = {x0:-1000, x1:1000, z0:-1000, z1:1000, y, at:() => y}
  const world = {boxes, circles:[], roofs:[], floors:[ground], away:1, version:1}
  const mat = new THREE.MeshStandardMaterial(), pole = gb => gb.add(new THREE.BoxGeometry(1, 1, 1), new THREE.Matrix4(), {tint:[1, 1, 1]})
  const folk = {list:[], said:[], hail(name, line) { this.said.push(line) }, startle() {}}
  const S = {scene:new THREE.Scene(), hideInDeck:[], hideInWater:[], kit:{pier:{pole}, mats:{pole:mat, rope:mat, sack:mat, thatch:mat}, goods:{}}}
  const cam = new THREE.PerspectiveCamera(48, 2, 0.1, 220)
  const part = await load({renderer, S, world, folk})
  man.belt = {drawn:false, draw(on) { this.drawn = on }}
  const p = new Player(world, document.createElement('canvas'), man)
  p.parts = [...also, part]
  Object.assign(p, {x, z, feet:y, looked:9})
  const tick = (seconds = 1 / 60, each) => {
    for (let t = Math.round(seconds * 60); t > 0; t--) {
      p.step(1 / 60)
      p.pose(1 / 60)
      p.offer = null
      p.acts = []
      cam.position.set(p.x, p.feet + 2, p.z + 3)
      cam.updateMatrixWorld()
      part.update(p, cam, 1 / 60)
      if (each?.()) return true
    }
    return false
  }
  const loaded = async ready => {
    for (let i = 0; i < 400 && !ready(); i++) tick(), await new Promise(f => later(f, 5))
    if (!ready()) throw new Error('never loaded')
  }
  return {p, part, world, folk, cam, tick, loaded}
}
