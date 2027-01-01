import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {loadFit} from '../../jetty/src/fit.js'
import {READY, SETS, equipment, price, workout} from '../../jetty/src/workout.js'
import {Group, MeshStandardMaterial} from 'three'

async function gym() {
  const {part, p, tick} = await field(loadFit)
  tick(.1)
  const [lift, bike] = equipment(new Group(), o => new MeshStandardMaterial(o)), step = workout(() => {}), {aiman, damak} = part.fit.bodies, seen = []
  const go = (o, seconds, held) => { let out; for (let t = 0; t < seconds - 1e-6; t += .05) out = step(o, .05, held, aiman, r => seen.push(r)); return out }
  const rep = (hold = .85) => { go(lift, hold, true); return go(lift, .75, false) }
  return {part, aiman, damak, lift, bike, seen, go, rep}
}

test('lifting needs timing, costs stamina and makes him stop to rest', async () => {
  const {aiman, damak, lift, seen, go, rep} = await gym(), before = JSON.stringify(damak)
  rep()
  rep(.3)
  assert.deepEqual(seen.map(r => r.ok), [true, false])
  assert.ok(aiman.strength > 15 && price('strength', aiman) > .1)
  for (let i = 0; i < 12 && !seen.at(-1).spent; i++) rep()
  assert.equal(seen.at(-1).spent, true)
  const n = seen.length
  rep()
  assert.equal(seen.length, n, 'pressing again does nothing while he is spent')
  go(lift, READY / .065 + 1, false)
  rep()
  assert.equal(seen.length, n + 1)
  assert.equal(JSON.stringify(damak), before)
})

test('three sets a day, kept in the saved game, and new ones tomorrow', async () => {
  const {part, aiman, lift, seen, go, rep} = await gym()
  for (let i = 0; i < 60 && (aiman.sets?.strength ?? 0) < SETS; i++) { rep(); go(lift, 5, false) }
  assert.equal(aiman.sets.strength, SETS)
  const n = seen.length, strong = aiman.strength
  assert.equal(go(lift, .1, false).done, true)
  for (let i = 0; i < 40; i++) rep()
  assert.deepEqual([seen.length, aiman.strength], [n, strong])
  assert.ok(strong > 16 && strong < 18.5, String(strong))
  const other = await field(loadFit)
  other.part.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.equal(other.part.fit.bodies.aiman.sets.strength, SETS)
  aiman.day(false)
  assert.ok(go(lift, .1, false).hold)
})

test('the bike pays only for a steady pace', async () => {
  const {aiman, bike, seen, go} = await gym()
  go(bike, .05, false)
  for (let i = 0; i < 60; i++) go(bike, .35, true), go(bike, .3, false)
  const steady = aiman.stamina
  assert.ok(seen.some(r => r.ok) && steady > 20)
  const b = await gym()
  b.go(b.bike, 20, true)
  assert.ok(b.seen.filter(r => r.ok).length < b.seen.length / 2, 'flat out is not training')
})
