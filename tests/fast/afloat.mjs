import * as THREE from 'three'
import {field, seed} from './field.mjs'
const {loadKapal} = await import('../../jetty/src/kapal.js')
const {loadDock} = await import('../../jetty/src/dock.js')
const {loadBattle} = await import('../../jetty/src/battle.js')
const {loadFight} = await import('../../jetty/src/fight.js')
const {bearing} = await import('../../jetty/src/float.js')
const {hour} = await import('../../jetty/src/hours.js')

const mat = () => new THREE.MeshStandardMaterial()
export async function sea(n = 1) {
  seed(n)
  hour('day')
  localStorage.clear()
  const parts = []
  const g = await field(async o => {
    Object.assign(o.S, {deckMesh:{children:[{material:mat()}]}, sun:{shadow:{matrix:new THREE.Matrix4()}}, noPre:[]})
    Object.assign(o.S.kit.mats, {wall:mat(), thatch:mat()})
    for (const load of [loadFight, loadKapal, loadDock, loadBattle]) parts.push(await load(o))
    return Object.assign({}, ...parts, {update:(...a) => { for (const p of parts) p.update(...a) }})
  }, {y:-6})
  const {kapal, battle, dock, fight} = g.part
  g.world.pitis = 10
  g.tick()
  await kapal.bring()
  kapal.moor(null)
  Object.assign(kapal.b, {x:-60, z:250, hd:1.6, speed:4})
  kapal.take(g.p)
  g.tick()
  await new Promise(f => setTimeout(f, 0))
  return {...g, kapal, battle, dock, fight, b:kapal.b}
}
export const chase = ({p, b, battle}) => () => {
  const o = battle.pack.filter(q => !q.out && !q.gone).sort((a, c) => a.d - c.d)[0]
  if (!o) return
  const a = bearing(b, o.b.x, o.b.z), s = Math.sign(a) || 1, turn = a - s * (Math.PI / 2 - (o.d > 80 ? 0.7 : 0))
  p.stickX = Math.max(-1, Math.min(1, -turn * 2))
  p.looked = 9
  b.up = true
  battle.fire()
}

