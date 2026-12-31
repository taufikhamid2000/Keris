import {createHash} from 'node:crypto'
import {field} from './field.mjs'

const drawn = []
const pen = new Proxy({}, {get:(_, k) => k === 'getImageData' ? (x, y, w, h) => ({data:new Uint8ClampedArray(w * h * 4)}) : (...a) => { drawn.push(k, ...a); return {addColorStop:(...s) => drawn.push(...s)} }, set:(_, k, v) => drawn.push(k, v)})
window.HTMLCanvasElement.prototype.getContext = () => pen

const THREE = await import('three')
const near = v => typeof v === 'number' ? Math.round(v * 1e3) / 1e3 + 0 : ArrayBuffer.isView(v) ? Array.from(v, near) : v
export const hash = v => createHash('sha256').update(JSON.stringify(v, (_, x) => near(x)) ?? '').digest('hex').slice(0, 12)

const lit = () => ({color:new THREE.Color(), light:new THREE.PointLight(), p:new THREE.Vector3(), full:1})
export async function build(load) {
  let S
  const {LAMPS} = await import('../../jetty/src/scene.js')
  const own = [lit(), lit(), lit(), lit()]
  LAMPS.push(...own)
  const made = await field(kit => {
    S = kit.S
    const mat = new THREE.MeshStandardMaterial({name:'glass'}), thing = {geo:new THREE.BoxGeometry(1, 1, 1), mat}
    S.kit.mats.thatch = mat
    S.kit.lamp = [thing]
    S.kit.goods = new Proxy({}, {get:() => [thing]})
    S.noPre = [new THREE.Group()]
    S.sun = new THREE.DirectionalLight()
    kit.folk.list.push({})
    return load(kit)
  }, {y:-50})
  return {...made, S, LAMPS, paint:hash(drawn)}
}

const material = m => [m.type, m.color, m.roughness, m.metalness, m.side, m.customProgramCacheKey(), !!m.map, !!m.normalMap, m.normalScale]
export function shape({part, world, folk, S}) {
  const meshes = [], bounds = new THREE.Box3()
  let vertices = 0
  for (const g of part.groups) {
    g.updateMatrixWorld(true)
    g.traverse(o => o.isMesh && meshes.push(o))
  }
  const parts = meshes.map(o => {
    const {attributes:a, index} = o.geometry
    vertices += a.position.count * (o.count ?? 1)
    if (o.isInstancedMesh) bounds.union(new THREE.Box3().setFromObject(o))
    return hash([a.position.array, a.normal?.array, a.uv?.array, a.color?.array, index?.array, o.matrixWorld.elements, o.instanceMatrix?.array, o.instanceColor?.array, o.frustumCulled, material(o.material)])
  })
  const at = [-9, -4.4, -1, 0, 0.7, 3.3, 8]
  const over = (list, f) => list.map(o => {
    const {x0, x1, z0, z1} = o
    return [x0, x1, z0, z1, o.y, o.closed, at.map(k => f(o)?.((x0 + x1) / 2 + k / 20 * (x1 - x0), (z0 + z1) / 2 - k / 21 * (z1 - z0)))]
  })
  const spot = o => meshes.indexOf(o)
  return {
    meshes:meshes.length, vertices, bounds:[...bounds.min, ...bounds.max].map(v => Math.round(v * 100) / 100), parts:hash(parts),
    boxes:world.boxes.length, circles:world.circles.length, solids:hash([world.boxes, world.circles]),
    floors:world.floors.length, ground:hash(over(world.floors, o => o.at)), roofs:world.roofs.length, cover:hash(over(world.roofs, o => o.h)),
    see:hash(part.see.map(spot)), hidden:hash([S.hideInDeck.map(spot), S.hideInWater.map(spot)]),
    people:folk.list.slice(1).map(p => p.name),
  }
}
