import test from 'node:test'
import assert from 'node:assert/strict'
import {field, seed} from './field.mjs'
const {HOMES, loadRide} = await import('../../jetty/src/ride.js')
const {approach} = await import('../../jetty/src/siul.js')
const {hypot, abs, sin, cos} = Math

async function yard(name = 'horse', boxes = []) {
  seed(1)
  const [x, z, yaw] = HOMES[name], side = name === 'horse' ? 1.1 : 2
  const f = await field(loadRide, {x:x + cos(yaw) * side, z:z - sin(yaw) * side, boxes})
  const h = f.part.herd.find(o => o.name === name)
  await f.loaded(() => h.steed)
  f.tick()
  return {...f, h, s:h.steed}
}
async function mounted(...a) {
  const f = await yard(...a)
  assert.equal(f.p.offer?.label, 'Ride')
  f.p.offer.go()
  assert.ok(f.tick(8, () => f.world.riding), 'he gets on')
  f.p.yaw = f.s.yaw + Math.PI
  return f
}

for (const [name, slow, fast] of [['horse', 3, 9], ['elephant', 1.2, 3]]) test(`he gets on the ${name}, rides, gallops and gets off beside it`, async () => {
  const {p, s, world, tick} = await mounted(name)
  assert.equal(world.riding, name)
  const from = [s.x, s.z], way = s.yaw
  p.press('KeyW')
  p.press('ShiftLeft')
  tick(5)
  assert.ok(s.speed > fast, String(s.speed))
  assert.ok((s.x - from[0]) * sin(way) + (s.z - from[1]) * cos(way) > slow * 4)
  assert.ok(hypot(p.x - s.x, p.z - s.z) < 0.01, 'he stays in the saddle')
  p.release('ShiftLeft')
  p.release('KeyW')
  assert.ok(tick(8, () => p.offer?.label === 'Get down'), 'it stops')
  assert.ok(abs(s.speed) < 1.3)
  p.offer.go()
  assert.ok(tick(5, () => !p.mode), 'he gets off')
  tick()
  assert.equal(world.riding, null)
  const d = hypot(p.x - s.x, p.z - s.z)
  assert.ok(d > 0.4 && d < 4, String(d))
  assert.ok(Number.isFinite(p.feet))
})

test('a gallop into a wall stops without passing through', async () => {
  const [x, z, yaw] = HOMES.horse, d = 25
  const wall = {x:x + sin(yaw) * d, z:z + cos(yaw) * d, hx:30, hz:0.5, a:yaw, y0:-1, y1:5}
  const {p, s, tick} = await mounted('horse', [wall])
  p.press('KeyW')
  p.press('ShiftLeft')
  let far = -9
  tick(8, () => { far = Math.max(far, (s.x - x) * sin(yaw) + (s.z - z) * cos(yaw)) })
  p.release('KeyW')
  p.release('ShiftLeft')
  assert.ok(far > 18, 'it reaches the wall: ' + far)
  assert.ok(far < d - 0.5, 'it stays on this side: ' + far)
})

test('steering turns the horse and Space hops', async () => {
  const {p, s, tick} = await mounted()
  const way = s.yaw
  p.press('KeyW')
  tick(1)
  p.press('KeyD')
  tick(1.5)
  assert.ok(abs(s.yaw - way) > 0.4)
  p.release('KeyD')
  p.press('Space')
  tick()
  p.release('Space')
  let high = 0
  tick(1.5, () => { high = Math.max(high, s.lift) })
  p.release('KeyW')
  assert.ok(high > 0.3, String(high))
  assert.equal(s.lift, 0)
})

test('the horse comes when he whistles', async () => {
  const {p, s, part, cam, tick} = await yard()
  Object.assign(p, {x:p.x + 30, z:p.z - 6})
  tick()
  part.whistle(p, cam)
  assert.ok(tick(30, () => hypot(s.x - p.x, s.z - p.z) < 4 && abs(s.speed) < 0.5), `${hypot(s.x - p.x, s.z - p.z)} m away`)
})

test('a horse already at the water’s edge still gets a route when he whistles from the sea', () => {
  const land = {soil:() => 0, floor:() => 0, clear:(x, z) => z < -20}, spec = {tall:2}
  const cam = {matrixWorld:{elements:[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]}, position:{x:0, z:-10}}
  const call = steed => approach({world:{circles:[], boxes:[]}, land, spec, cam, hero:{x:0.5, z:-16.5, feet:-1.4}, steed:{circles:[], y:0, ...steed}})
  const far = call({x:0.5, z:-40}).path.at(-1)
  for (const [x, z] of [far, [0.5, -20.5], [0.1, -20.9]]) {
    const {path, fresh} = call({x, z})
    assert.equal(fresh, false)
    assert.ok(path.length > 0 && path.flat().every(Number.isFinite), `${x}, ${z}`)
  }
})
