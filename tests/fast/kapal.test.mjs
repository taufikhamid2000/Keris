import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {field} from './field.mjs'
const {loadKapal, HOME} = await import('../../jetty/src/kapal.js')
const {flow} = await import('../../jetty/src/current.js')
const {PORTS} = await import('../../jetty/src/berths.js')

const mat = () => new THREE.MeshStandardMaterial()
export const harbour = async (more = {}, next) => {
  const pier = PORTS[0]
  const load = async o => {
    Object.assign(o.S, {deckMesh:{children:[{material:mat()}]}, sun:{shadow:{matrix:new THREE.Matrix4()}}, noPre:[]})
    Object.assign(o.S.kit.mats, {wall:mat(), thatch:mat()})
    o.world.floors.push({x0:pier.x - 1.05, x1:pier.x + 1.05, z0:-20, z1:pier.z1, y:0})
    const a = await loadKapal(o), b = await next?.(o)
    return b ? {...a, dock:b.dock, update(...x) { a.update(...x); b.update(...x) }} : a
  }
  const g = await field(load, {x:HOME.x, z:-3.8, y:-6, ...more})
  Object.assign(g.p, {feet:g.p.floor(HOME.x, -3.8, 1), hail:null})
  g.tick()
  await g.part.kapal.bring()
  return {...g, k:g.part.kapal, b:g.part.kapal.b}
}
const quay = async () => {
  const {loadDock} = await import('../../jetty/src/dock.js')
  let dock
  const g = await harbour({}, async o => { dock = await loadDock(o); return dock })
  return {...g, dock:dock.dock, keep:dock.keep, recall:dock.recall}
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

test('at the jetty he buys, sells, carries cargo, hires and improves the ship', async () => {
  const g = await quay(), {p, dock, world, k} = g, {hold} = dock
  const box = document.getElementById('dock'), row = label => [...box.querySelectorAll('nav button')].find(b => b.querySelector('span').textContent === label)
  const arrow = (label, way) => row(label).querySelectorAll('i')[way > 0 ? 1 : 0].click()
  world.pitis = 60
  k.fire = () => {}
  g.tick()
  dock.open('upeh')
  assert.ok(world.live && !box.hidden)
  row('Buy and sell').click()
  arrow('Pepper', 1)
  arrow('Pepper', 1)
  assert.equal(hold.goods.pepper, 2)
  assert.ok(world.pitis < 60 && world.pitis > 35)
  arrow('Cloves', 1)
  assert.match(box.querySelector('p').textContent, /They have none to sell/)
  arrow('Pepper', -1)
  assert.equal(hold.goods.pepper, 1)
  row('Back').click()
  row('Carry cargo for pay').click()
  box.querySelector('nav button').click()
  assert.equal(hold.freight.length, 1)
  row('Back').click()
  const [f] = hold.freight, before = world.pitis
  dock.close()
  assert.ok(!world.halt && p.mode === null)
  g.tick(0.1)
  dock.open(f.to)
  box.querySelector('nav button').click()
  assert.equal(world.pitis, before + f.pay)
  assert.equal(hold.freight.length, 0)
  dock.close()
  world.pitis = 500
  dock.open('upeh', 'yard')
  row('Pay for the ship').click()
  assert.equal(dock.owe, 0)
  row('A deeper hold').click()
  assert.equal(hold.room, 20)
  row('More guns').click()
  assert.ok(k.hull.mounts.every(m => m.on))
  row('Sails').click()
  row('Red bands').click()
  assert.equal(dock.paint.sail, 'red')
  row('Back').click()
  row('Back').click()
  row('Hire crew').click()
  row('A pilot').click()
  assert.ok(dock.hands.pilot && k.sight)
  dock.close()
  Object.assign(keep, {dock:g.keep().dock, pitis:world.pitis})
})

test('cargo, crew and paint come back with the saved game', async () => {
  const g = await quay(), {dock, k} = g
  g.recall(JSON.parse(JSON.stringify(keep)))
  g.tick(0.2)
  assert.equal(dock.hold.room, 20)
  assert.equal(dock.hold.goods.pepper, 1)
  assert.equal(dock.owe, 0)
  assert.equal(dock.paint.sail, 'red')
  assert.ok(k.hull.mounts.every(m => m.on) && k.sight)
})

test('the crew brings the ship when he is at a jetty without her', async () => {
  const g = await quay(), {b, dock, tick} = g
  Object.assign(g.p, {x:PORTS[0].x, z:0, feet:0})
  tick(0.2)
  g.part.recall({kapal:{x:0, z:200, hd:1, port:null}})
  tick(0.1)
  dock.open('hilir')
  const first = [...document.querySelectorAll('#dock')].at(-1).querySelector('nav button')
  assert.equal(first.querySelector('span').textContent, 'Send for the ship')
  first.click()
  tick(18)
  assert.equal(b.port, 'hilir')
  assert.ok(Math.hypot(b.x - PORTS[1].berth.x, b.z - PORTS[1].berth.z) < 0.01)
})

test('the lookout still calls shallow water right after the helmsman turns her back from the edge', async () => {
  const {p, b, k, folk, tick} = await harbour()
  k.moor(null)
  Object.assign(b, {x:964.9, z:300, hd:-Math.PI / 2, speed:6})
  k.take(p)
  tick(0.3)
  assert.ok(folk.said.some(s => /open strait/.test(s)), folk.said.join('|'))
  folk.said.length = 0
  Object.assign(b, {x:610, z:285, hd:0, speed:6})
  tick(1)
  assert.ok(folk.said.some(s => /Shallow water|Land ahead/.test(s)), folk.said.join('|'))
})

test('the ship only shakes the camera when he wants it', async () => {
  const {taste} = await import('../../jetty/src/taste.js'), {p, b, k, cam, tick} = await harbour(), was = taste.shake
  k.moor(null)
  Object.assign(b, {x:-60, z:250, anchored:true})
  k.take(p)
  const jump = () => { tick(2); const from = cam.position.clone(); k.shake(3); tick(1 / 60); return cam.position.distanceTo(from) }
  taste.shake = 0
  assert.ok(jump() < 0.05)
  delete taste.shake
  assert.ok(jump() > 0.2)
  taste.shake = was
})

test('the strait runs west, the river runs to the sea, and still water stays still', () => {
  const [u, v] = flow(0, 330)
  assert.ok(u < -0.5 && Math.abs(v) < 0.3)
  assert.ok(flow(-129, -60)[1] > 0.3, 'river ' + flow(-129, -60))
  assert.ok(Math.hypot(...flow(0, 5)) < 0.1 && Math.hypot(...flow(30, -110)) < 0.1)
  for (let x = -900; x < 900; x += 90) for (let z = -400; z < 470; z += 60) assert.ok(Math.hypot(...flow(x, z)) <= 1.1, x + ' ' + z)
})

test('the ship drifts slowly with the current at the helm, and stays put at anchor', async () => {
  const {p, b, k, tick} = await harbour()
  k.moor(null)
  Object.assign(b, {x:0, z:330, hd:0, speed:0})
  k.take(p)
  tick(10)
  assert.ok(b.x < -4 && b.x > -11, 'drifted to ' + b.x)
  k.free()
  Object.assign(b, {speed:0, sail:0})
  const {x} = b
  tick(5)
  assert.equal(b.x, x)
})

test('rice, cloth and tin aboard each help one man of the crew, songket and tengkolok help his purse', async () => {
  const g = await quay(), {dock, k, world, p, tick} = g, {hold, hands} = dock, box = [...document.querySelectorAll('#dock')].at(-1)
  const row = label => [...box.querySelectorAll('nav button')].find(b => b.querySelector('span').textContent.startsWith(label))
  Object.assign(hands, {rowers:true, gunner:true, carpenter:true})
  dock.fit()
  tick(0.1)
  const {oars} = k.quick, {load} = k
  hold.goods.rice = 1
  tick(0.1)
  assert.ok(k.quick.oars > oars && k.load === load)
  delete hold.goods.rice
  Object.assign(hold.goods, {cloth:1, tin:1})
  tick(0.1)
  assert.ok(k.quick.oars === oars && k.load < load)
  k.health = 0.8
  k.b.port = null
  p.mode = null
  tick(30)
  assert.ok(k.health > 0.85)
  p.mode = p.action = null
  k.b.port = 'hilir'
  world.fine = world.pitis = 0
  hold.freight.push({key:'x', what:'fish', to:'hilir', n:4, pay:20})
  const shop = {wearing:{}}
  p.parts.push({shop})
  const price = () => { dock.open('hilir', 'goods'); const t = row('Cloth').textContent; dock.close(); return t }
  const plain = price()
  world.fine = 1
  assert.notEqual(price(), plain)
  dock.open('hilir')
  assert.match(row('Hand over').textContent, /20/)
  dock.close()
  shop.wearing['damak:fold'] = 'tengkolok'
  dock.open('hilir')
  assert.match(row('Hand over').textContent, /22/)
  row('Hand over').click()
  assert.equal(world.pitis, 22)
  dock.close()
  world.fine = 0
})

test('a second ship is bought, sails differently, keeps her own hull and both come back with the save', async () => {
  const g = await quay(), {dock, k, b, p, world, tick} = g, {hold, ships} = dock
  const box = [...document.querySelectorAll('#dock')].at(-1), row = label => [...box.querySelectorAll('nav button')].find(o => o.querySelector('span').textContent === label)
  world.pitis = 300
  dock.open('upeh', 'ships')
  row('Camar, penjajap').click()
  assert.match(box.querySelector('p').textContent, /Pay for the Helang Laut first/)
  assert.equal(world.pitis, 300)
  dock.close()
  g.recall({dock:{owe:0}})
  hold.goods.rice = 9
  dock.open('upeh', 'ships')
  row('Camar, penjajap').click()
  assert.equal(world.pitis, 60)
  row('Camar, penjajap').click()
  assert.match(box.querySelector('p').textContent, /too small/)
  assert.equal(k.k.name, 'lancaran')
  hold.goods.rice = 7
  k.health = 0.5
  const big = k.hull
  row('Camar, penjajap').click()
  dock.close()
  assert.equal(k.k.name, 'penjajap')
  tick(0.2)
  assert.ok(!big.group.visible && k.hull !== big && k.health === 1 && hold.room === 8)
  assert.ok(k.quick.sail > 11 && k.quick.nimble > 1.4 && k.hull.mounts.every(m => m.on))
  Object.assign(p, {x:b.x, z:b.z, feet:0, mode:null})
  p.feet = p.floor(p.x, p.z, 1)
  tick(0.3)
  assert.ok(k.aboard(), 'her deck holds him at ' + p.feet)
  k.take(p)
  b.up = true
  tick(20)
  assert.ok(b.speed > 5 && b.port === null)
  const save = JSON.parse(JSON.stringify([g.part.keep(), g.keep()]))
  const n = await quay()
  n.part.recall(save[0])
  n.recall(save[1])
  n.tick(0.2)
  assert.deepEqual([n.k.k.name, n.dock.hold.room, n.dock.ships.lancaran.health], ['penjajap', 8, 0.5])
  assert.ok(Math.abs(n.b.x - b.x) < 1)
  n.part.recall({kapal:{x:0, z:200, hd:1}})
  assert.equal(n.k.k.name, 'lancaran', 'an old save has only the first ship')
})
