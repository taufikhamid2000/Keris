import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {field, seed} from './field.mjs'
const {loadSwim} = await import('../../jetty/src/swim.js')
const {loadWreck, WRECK, LUNGS} = await import('../../jetty/src/wreck.js')
const {JONG, shape} = await import('../../jetty/src/vessel.js')
const {SWIM} = await import('../../src/swim.js')
const {hour} = await import('../../jetty/src/hours.js')

window.__off = new Set()
const f = shape(JONG), [cu, cv] = WRECK.chest
const IN = [...WRECK.doors.map((v, n) => [(n % 2 ? -1 : 1) * (f.half(v) - 0.85), v]), [cu, cv + 0.6]]
const PATH = IN.map(([u, v]) => [WRECK.x + u, WRECK.z + v])
async function dive(save) {
  seed(3)
  hour('day')
  const parts = [], teacher = {b:{x:0, y:0, z:0, name:'Pak Damar'}}
  const g = await field(async o => {
    const m = {material:new THREE.MeshStandardMaterial()}
    Object.assign(o.S, {deckMesh:{children:[m]}, noPre:[]})
    for (const load of [loadSwim, loadWreck]) parts.push(await load(o))
    return {...parts[0], ...parts[1], fight:{teacher}, update(p, c, dt) { for (const q of parts) q.update(p, c, dt); g.offer = p.offer; g.acts = p.acts }}
  }, {x:WRECK.x, z:WRECK.z + 14, y:-6})
  if (save) g.part.recall(save)
  g.p.heard = []
  g.p.tell = t => (g.told ??= []).push(t)
  g.tick(1)
  return g
}
const steer = ({p}, [x, z], keys) => {
  p.yaw = Math.atan2(p.x - x, p.z - z)
  p.pitch = 0
  if (keys) p.keys.add('KeyW')
  else p.stickZ = 1
}
const along = (g, path, keys, most = 60) => {
  let i = 0, t = 0
  while (i < path.length && t < most) {
    steer(g, path[i], keys)
    g.tick(1 / 60)
    t += 1 / 60
    if (g.p.mode?.name !== 'swim' || g.told?.some(t => /ran out/.test(t))) break
    if (Math.hypot(g.p.x - path[i][0], g.p.z - path[i][1]) < 0.4) i++
  }
  return {t, done:i === path.length}
}
const hole = [WRECK.x, WRECK.z + 7.8], down = g => { g.p.press('KeyC'); g.tick(1.6); g.p.release('KeyC') }

test('before training he sees the wreck, reads the marker, and cannot reach the hold', async () => {
  const g = await dive(), {p, part, world} = g
  assert.equal(p.mode?.name, 'swim')
  assert.equal(part.wreck.note, 'A wreck')
  assert.ok(along(g, [hole]).done)
  p.stickZ = 0
  g.tick(0.5)
  assert.equal(g.offer?.label, 'Look')
  g.offer.go()
  assert.match(g.told.at(-1), /Pak Damar/)
  assert.equal(part.wreck.note, 'Wreck: the hold is beyond my breath')
  down(g)
  assert.ok(p.mode.under && p.feet < -3.6, 'he is inside, at ' + p.feet)
  const r = along(g, PATH, false, 40)
  assert.ok(!r.done, 'reached the hold in ' + r.t)
  p.stickZ = 0
  g.tick(1)
  assert.match(g.told.at(-1), /ran out of air/)
  assert.ok(p.feet > -3.2 && Math.hypot(p.x - hole[0], p.z - hole[1]) < 3, `back at ${p.x} ${p.feet} ${p.z}`)
  assert.equal(world.pitis, undefined)
})

test('pressing up under the deck does not give him free air', async () => {
  const g = await dive(), {p} = g
  along(g, [hole])
  down(g)
  along(g, PATH.slice(0, 1))
  p.stickZ = 0
  p.press('Space')
  g.tick(1)
  p.release('Space')
  assert.ok(p.feet < -3.4, 'the deck holds him down at ' + p.feet)
  assert.ok(g.tick(14, () => g.told?.some(t => /ran out of air/.test(t))))
})

for (const keys of [true, false]) test(`after training he reaches the hold and gets back with ${keys ? 'the keyboard' : 'the touch stick'}`, async () => {
  const g = await dive({wreck:{seen:true, ready:true}}), {p, world} = g
  assert.equal(g.part.wreck.note, 'Wreck: I can reach the hold now')
  along(g, [hole], keys)
  down(g)
  const a = along(g, PATH, keys)
  assert.ok(a.done, 'stuck at ' + [p.x - WRECK.x, p.feet, p.z - WRECK.z])
  assert.equal(g.offer?.label, 'Open the chest')
  g.offer.go()
  assert.equal(world.pitis, WRECK.reward)
  const b = along(g, [...PATH.slice(0, -1).reverse(), hole], keys)
  assert.ok(b.done)
  p.keys.clear()
  p.stickZ = 0
  p.press('Space')
  assert.ok(g.tick(3, () => p.feet > -3.1))
  assert.ok(a.t + 1.6 > LUNGS[0] && a.t + b.t + 1.6 < LUNGS[1] - 8, `in ${a.t}, out ${b.t}`)
  assert.equal(g.part.wreck.note, 'Wreck: the hold is empty')
})

test('Pak Damar’s practice takes three breaths let go at the right time, and is saved', async () => {
  const g = await dive(), {p, part} = g, {wreck} = part
  assert.equal(SWIM.breath, LUNGS[0])
  p.mode = null
  Object.assign(p, {feet:0})
  wreck.practise()
  g.tick(1)
  g.offer.go()
  g.tick(3)
  for (let i = 0; i < 3; i++) {
    assert.ok(!wreck.ready)
    assert.ok(g.tick(12, () => g.offer.text === 'Breathe out now'))
    p.press('Space')
    g.tick(0.1)
    p.release('Space')
    g.tick(2)
  }
  assert.ok(wreck.ready)
  assert.ok(p.mode?.name !== 'breath')
  assert.equal(SWIM.breath, LUNGS[1])
  const save = JSON.parse(JSON.stringify(part.keep()))
  part.recall({})
  assert.equal(SWIM.breath, LUNGS[0])
  assert.equal(wreck.note, 'A wreck')
  part.recall(save)
  assert.equal(SWIM.breath, LUNGS[1])
})
