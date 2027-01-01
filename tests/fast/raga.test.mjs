import test from 'node:test'
import assert from 'node:assert/strict'
import {field, seed} from './field.mjs'
const {loadRaga, RING, RIVALS} = await import('../../jetty/src/raga.js')

async function ring(n = 1, also) {
  seed(n * 7919 + 12345)
  const f = await field(loadRaga, {x:RING.x - 1.7, z:RING.z + .8, also})
  f.cam?.position.set(RING.x, 2, RING.z + 5)
  await f.loaded(() => f.part.raga.ready)
  f.tick(.1)
  return {...f, raga:f.part.raga}
}
const keepUp = (f, until, seconds, miss = false) => f.tick(seconds, () => {
  const s = f.raga.state
  if (s.state === 'fly' && s.to === 2 && !miss && s.left < .12 && s.left > 0) f.raga.kick()
  return until(s)
})
const wait = ms => new Promise(f => setTimeout(f, ms))

test('after ten, the boys ask him to play for the kampung, and no is an answer', async () => {
  const f = await ring()
  f.p.offer.go()
  keepUp(f, s => s.count > 9, 60)
  assert.ok(f.raga.state.count > 9)
  keepUp(f, s => s.chat, 40, true)
  assert.equal(f.raga.state.chat, true)
  assert.equal(f.p.offer.label, 'Play')
  f.p.acts.find(a => a.label === 'Not now').go()
  f.tick(.1)
  assert.equal(f.raga.state.duel, null)
  assert.ok(f.p.acts.some(a => a.label === 'Play the contest'))
})

test('first to three: good play wins money and the next rival, and it is saved', async () => {
  const f = await ring(2), purse = f.world.pitis ?? (f.world.pitis = 10)
  f.p.offer.go()
  f.raga.challenge()
  for (let i = 0; i < 4; i++) await wait(300)
  for (let i = 0; i < 40 && !f.raga.state.duel; i++) await wait(50)
  assert.equal(f.raga.state.duel[2], RIVALS[0].name)
  keepUp(f, s => s.won > 0 || s.duel?.[1] > 2, 400)
  assert.equal(f.raga.state.won, 1)
  assert.equal(f.world.pitis, purse + RIVALS[0].prize)
  assert.deepEqual(f.part.keep().raga, {won:1, asked:false})
  f.tick(6)
  assert.equal(f.raga.state.duel, null)
})

test('a man who never kicks loses, and can try again', async () => {
  const f = await ring(3)
  f.p.offer.go()
  f.raga.challenge()
  for (let i = 0; i < 4; i++) await wait(300)
  for (let i = 0; i < 40 && !f.raga.state.duel; i++) await wait(50)
  keepUp(f, s => !s.duel, 200, true)
  assert.deepEqual([f.raga.state.won, f.raga.state.asked], [0, true])
  f.tick(.1)
  assert.ok(f.p.acts.some(a => a.label === 'Play the contest'))
})

test('a player who never drops the ball is asked too', async () => {
  const f = await ring(4)
  f.p.offer.go()
  keepUp(f, s => s.chat, 90)
  assert.equal(f.raga.state.chat, true)
  assert.ok(f.raga.state.best >= 15)
})
