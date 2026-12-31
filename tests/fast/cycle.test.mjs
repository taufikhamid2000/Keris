import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.fetch = async () => { throw new Error('offline') }
globalThis.FILES = []
const {clockwork, phase, PERIODS} = await import('../../jetty/src/cycle.js')
const {air, early, hour, mist} = await import('../../jetty/src/hours.js')
const {G} = await import('../../jetty/src/shading.js')
const settle = () => new Promise(r => setTimeout(r))

test('a full day takes 48 minutes and visits the five periods in order', async () => {
  hour('evening')
  const c = clockwork(48), seen = [air.to]
  let light = air.sun, jump = 0, t = 0
  for (; t < 48 * 60 + 1; t += 0.05) {
    c.step(0.05)
    if (t % 60 < 0.05) await settle()
    if (c.due) c.cross(), light = air.sun
    jump = Math.max(jump, Math.abs(air.sun - light))
    light = air.sun
    if (seen.at(-1) !== air.to) seen.push(air.to)
  }
  assert.deepEqual(seen, ['evening', 'night', 'morning', 'day', 'sunset', 'evening'])
  assert.ok(Math.abs(c.time - 19) < 0.05, String(c.time))
  assert.ok(jump < 0.02, String(jump))
})

test('frozen time leaves the light alone', () => {
  hour('sunset')
  const c = clockwork(0)
  for (let i = 0; i < 100; i++) c.step(60)
  assert.equal(air.name, 'sunset')
})

test('the clock follows sleep, a watched sunset and the return from 2026', () => {
  hour('evening')
  const c = clockwork(48)
  for (const [, name] of PERIODS) {
    hour(name)
    c.step(0.01)
    assert.equal(phase(c.time).name, name)
    assert.equal(air.name, name)
  }
  hour('sunset', 'day', 0.4)
  c.step(0.01)
  assert.ok(Math.abs(c.time - 17.1) < 0.01)
  assert.equal(air.name, 'day')
  hour(air.name)
  c.step(0.01)
  assert.equal(air.name, 'day')
})

test('a change of sky waits for a fight or sleep to end', () => {
  const c = clockwork(48)
  hour('sunset')
  for (let i = 0; i < 4000; i++) c.step(0.075, false)
  assert.equal(c.due, null)
  assert.equal(air.name, 'sunset')
  c.step(0.075, true)
  assert.equal(c.due.name, 'evening')
})

test('mist lies low before sunrise, burns off after it and never thins the dive', () => {
  assert.deepEqual([3, 5.5, 7.5, 18].map(t => Math.round(early(t))), [0, 1, 0, 0])
  hour('morning', 'night', 0.3)
  const [x, y, z] = air.uFogP.toArray()
  mist(1, true)
  assert.notEqual(G.uFogP.value.y, air.uFogP.y)
  mist(1)
  assert.deepEqual(G.uFogP.value.toArray(), air.uFogP.toArray())
  assert.ok(air.uFogP.x < x && air.uFogP.y > y && air.uFogP.z < z)
  mist(0)
  assert.deepEqual(air.uFogP.toArray().slice(0, 3), [x, y, z])
})

test('the sun keeps its wide shadow box after the shore shrinks it, and moves in whole texels', async () => {
  const {loadHours, hour, steady} = await import('../../jetty/src/hours.js')
  const {DirectionalLight, Scene, Vector3} = await import('three')
  const sun = new DirectionalLight(), S = {sun, scene:new Scene(), leaves:[]}
  hour('day')
  const part = loadHours({S}), hero = {x:-300, z:-96, feet:1}
  part.update(hero)
  const {right, far} = sun.shadow.camera
  assert.ok(far > sun.position.distanceTo(sun.target.position) + 20)
  Object.assign(sun.shadow.camera, {left:-17, right:17, top:17, bottom:-17, far:45})
  part.update(hero)
  assert.deepEqual([sun.shadow.camera.right, sun.shadow.camera.far], [right, far])
  const way = new Vector3(0.4, 0.74, 0.54).normalize(), a = steady(new Vector3(3.2, 1, 7.7), way, 0.03).clone(), b = steady(new Vector3(9.9, 1, 2.1), way, 0.03).clone()
  const side = new Vector3().crossVectors(new Vector3(0, 1, 0), way).normalize(), steps = b.sub(a).dot(side) / 0.03
  assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6)
})
