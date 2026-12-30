import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {catches, glide, heading, TOP, windAt} = await import('../../jetty/src/sail.js')

const sail = (off, seconds = 40) => {
  const wind = {to:0.4, force:1}, b = {x:0, z:0, hd:0, speed:0, sail:1}
  b.hd = Math.PI + wind.to - off
  assert.ok(Math.abs(Math.atan2(Math.sin(heading(b.hd) - wind.to + off), Math.cos(heading(b.hd) - wind.to + off))) < 1e-9)
  for (let i = 0; i < seconds * 60; i++) { const [x, z] = glide(b, 0, 0, 1 / 60, wind); b.x += x; b.z += z }
  return b
}

test('wind behind or beside him is fast, straight into it goes nowhere', () => {
  assert.ok(sail(0).speed > 5.5)
  assert.ok(sail(Math.PI / 2).speed > 7)
  assert.ok(sail(2).speed < sail(Math.PI / 2).speed)
  assert.ok(sail(Math.PI).speed < 0.05)
  assert.ok(sail(Math.PI / 2).speed <= TOP)
})

test('he still reaches a place upwind by zigzagging', () => {
  const wind = {to:0, force:0.9}, b = {x:0, z:0, hd:0, speed:0, sail:1}
  for (let leg = 0; leg < 6; leg++) for (let i = 0; i < 20 * 60; i++) {
    const want = (leg % 2 ? 1 : -1) * 2.15, off = Math.atan2(Math.sin(want - heading(b.hd)), Math.cos(want - heading(b.hd)))
    const [x, z] = glide(b, Math.max(-1, Math.min(1, -off * 2)), 0, 1 / 60, wind)
    b.x += x
    b.z += z
  }
  assert.ok(b.z < -60, 'only got to ' + b.z)
})

test('the wind never drops or spins about', () => {
  for (let t = 0; t < 4000; t += 5) {
    const a = windAt(t), b = windAt(t + 5)
    assert.ok(a.force >= 0.6 && a.force <= 1 && Math.abs(a.to - b.to) < 0.08)
  }
  assert.equal(catches(Math.PI), 0)
})

test('a cargo is taken from one trader and paid for by the other, with the sampan close by', async () => {
  const {field} = await import('./field.mjs'), {Group} = await import('three'), {loadSail} = await import('../../jetty/src/sail.js')
  const boat = {x:5, z:0, hd:0, speed:0, rolling:0}
  const {p, part, world, folk, tick} = await field(loadSail, {also:[{boat, body:new Group()}]})
  const [run] = part.sail.runs
  world.pitis = 1
  folk.list = [{name:run.from, x:0, y:0, z:1}]
  tick()
  p.acts.find(a => a.label === 'Take the cargo').go()
  folk.list = [{name:run.to, x:0, y:0, z:1}]
  boat.x = 400
  tick()
  assert.equal(p.offer, null)
  boat.x = 20
  tick()
  p.offer.go()
  assert.equal(world.pitis, 1 + run.pay)
  tick()
  assert.equal(p.offer, null)
})
