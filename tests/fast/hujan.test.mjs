import test from 'node:test'
import assert from 'node:assert/strict'
import {GYM, sheltered, weather} from '../../jetty/src/hujan.js'
import {stations} from '../../jetty/src/workout.js'

test('the rain stops, the ground dries, and it comes back later', () => {
  const w = weather(() => 0.5), seen = []
  for (let i = 0; i < 9000; i++) {
    w.step(0.1, false, true)
    if (w.news) seen.push([w.news, w.damp])
  }
  assert.deepEqual(seen.slice(0, 3).map(s => s[0]), ['stopped', 'started', 'stopped'])
  assert.ok(seen[1][1] < 0.2, 'the ground was nearly dry before the next shower')
})

test('he gets wet only in the open, and dries indoors', () => {
  const w = weather()
  w.force(true, 1e9)
  for (let i = 0; i < 300; i++) w.step(0.1, true, false)
  assert.equal(w.soaked, 1)
  for (let i = 0; i < 600; i++) w.step(0.1, false, true)
  assert.equal(w.soaked, 0)
  assert.ok(!sheltered(-3, 10, 'yard') && sheltered(0.5, 8, 'porch'))
  for (const {at} of stations) assert.ok(sheltered(at[0], at[2], 'yard'), 'the gym has a roof')
  assert.equal(GYM.length, 4)
})
