import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {loadLorong, WAYS, HOUSE} = await import('../../jetty/src/lorong.js')
const {MS} = await import('../../jetty/src/words.js')

const deck = {x:-13.2, z:-43, hx:3.3, hz:2.8, a:0, y0:0.95, y1:1.25}
const start = async (x, z, y = 0) => {
  const f = await field(loadLorong, {x, z, boxes:[deck]})
  f.p.feet = f.p.floor(x, z, y)
  f.tick()
  return f
}
const act = (f, text) => {
  assert.equal(f.p.offer?.text, text)
  f.p.offer.go()
}

test('he crawls under the house, goes up through the board and comes back the same way', async () => {
  const f = await start(-14, -39.6), {p, tick, part} = f
  p.heading = Math.PI
  p.yaw = 0
  tick()
  act(f, 'Crawl under the house')
  p.keys.add('KeyW')
  tick(2)
  p.keys.clear()
  assert.equal(p.mode.name, 'crouch')
  assert.ok(p.mode.under)
  p.press('KeyC')
  tick()
  p.release('KeyC')
  assert.ok(p.mode, 'he cannot stand up into the floor')
  Object.assign(p, {x:-12.9, z:-44.3})
  tick()
  act(f, 'Push up the loose board')
  tick(1.5)
  assert.equal(p.mode, null)
  assert.ok(Math.abs(p.feet - 1.25) < 0.01)
  assert.deepEqual(part.keep(), {ways:['board']})
  act(f, 'Lift the loose board')
  tick(1.5)
  assert.ok(p.feet < 0.1)
  p.keys.add('KeyW')
  tick(4)
  p.keys.clear()
  assert.equal(p.mode, null)
  assert.ok(p.z < HOUSE.z0)
})

test('the log and the stake work both ways and are kept in the save', async () => {
  for (const id of ['log', 'stake']) {
    const [a, b] = WAYS.find(w => w.id === id).ends, f = await start(a.x, a.z), {p, tick, part} = f
    a.y = b.y = 0
    tick()
    for (const [o, to] of [[a, b], [b, a]]) {
      act(f, o.text)
      tick(1.5)
      assert.equal(p.mode, null)
      assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.05)
    }
    const kept = part.keep()
    part.recall({})
    assert.deepEqual(part.keep(), {ways:[]})
    part.recall({...kept, ways:[...kept.ways, 'nonsense']})
    assert.deepEqual(part.keep(), {ways:[id]})
  }
})

test('every way has Malay', () => {
  for (const w of WAYS) for (const s of [w.name, ...w.ends.map(o => o.text)]) assert.ok(MS[s], s)
})
