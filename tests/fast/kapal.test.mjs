import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {field} from './field.mjs'
const {loadKapal, HOME} = await import('../../jetty/src/kapal.js')
const {PORTS} = await import('../../jetty/src/berths.js')

const mat = () => new THREE.MeshStandardMaterial()
export const harbour = async (more = {}) => {
  const pier = PORTS[0]
  const load = o => {
    Object.assign(o.S, {deckMesh:{children:[{material:mat()}]}, sun:{shadow:{matrix:new THREE.Matrix4()}}, noPre:[]})
    Object.assign(o.S.kit.mats, {wall:mat(), thatch:mat()})
    o.world.floors.push({x0:pier.x - 1.05, x1:pier.x + 1.05, z0:-20, z1:pier.z1, y:0})
    return loadKapal(o)
  }
  const g = await field(load, {x:HOME.x, z:-3.8, y:-6, ...more})
  Object.assign(g.p, {feet:g.p.floor(HOME.x, -3.8, 1), hail:null})
  g.tick()
  await g.part.kapal.bring()
  return {...g, k:g.part.kapal, b:g.part.kapal.b}
}
const press = (p, key, on = true) => on ? p.press(key) : p.release(key)
const keep = {}
const offered = g => { let o = null; const at = g.part.update; g.part.update = (p, c, dt) => { at(p, c, dt); o = {offer:p.offer, acts:p.acts}; }; return () => o }

test('he boards over the plank, walks the deck and is held by the rail', async () => {
  const g = await harbour(), {p, b, k} = g
  Object.assign(p, {x:-290.3, z:6.1, feet:0, yaw:-Math.PI / 2, heading:Math.PI / 2, turned:Math.PI / 2})
  press(p, 'KeyW')
  g.tick(1.1)
  press(p, 'KeyW', false)
  g.tick(0.3)
  assert.ok(k.aboard(), `he stands at ${p.x.toFixed(1)}, ${p.feet.toFixed(2)}`)
  assert.ok(p.feet < -0.1 && p.feet > -0.6)
  Object.assign(p, {x:b.x, z:4, yaw:-Math.PI / 2})
  p.feet = p.floor(p.x, p.z, 1)
  press(p, 'KeyW')
  g.tick(4)
  assert.ok(k.aboard(), 'the rail keeps him in')
})

test('he takes the helm, casts off, sails, anchors and walks about again', async () => {
  const g = await harbour(), {p, b, k} = g, seen = offered(g)
  Object.assign(p, {x:b.x, z:-3.8})
  p.feet = p.floor(p.x, p.z, 2)
  g.tick(0.1)
  assert.equal(seen().offer?.label, 'Take the helm')
  seen().offer.go()
  g.tick(0.1)
  assert.equal(p.mode.name, 'helm')
  assert.equal(seen().offer.label, 'Leave the helm')
  seen().acts[0].go()
  g.tick(25)
  assert.equal(b.port, null)
  assert.ok(b.speed > 3 && b.z > 40, `speed ${b.speed} at ${b.z}`)
  assert.equal(seen().offer.label, 'Anchor')
  seen().offer.go()
  g.tick(12)
  assert.equal(p.mode, null)
  assert.ok(k.aboard() && Math.abs(b.speed) < 0.5)
  Object.assign(keep, g.part.keep())
})

test('the ship is where he left her after loading, and he can moor her again', async () => {
  const g = await harbour(), {p, b} = g, seen = offered(g)
  g.part.recall({kapal:{...keep.kapal, at:true}})
  assert.deepEqual([b.x, b.z], [keep.kapal.x, keep.kapal.z])
  assert.equal(p.mode.name, 'helm')
  Object.assign(b, {x:PORTS[0].berth.x + 9, z:14, hd:0.4, speed:2})
  g.tick(0.2)
  assert.equal(seen().offer.label, 'Moor')
  seen().offer.go()
  g.tick(9)
  assert.equal(b.port, 'upeh')
  assert.ok(Math.hypot(b.x - PORTS[0].berth.x, b.z - PORTS[0].berth.z) < 0.01)
  assert.equal(p.mode, null)
  b.x = PORTS[0].x - 8
  g.part.recall({kapal:{x:5000, z:NaN, hd:1}})
  assert.equal(b.port, 'upeh', 'a broken save changes nothing')
})
