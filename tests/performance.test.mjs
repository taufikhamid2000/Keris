import assert from 'node:assert/strict'
import test from 'node:test'
import {createMonitor} from '../src/performance.js'

function sample(m, ms, count) {
  const reports = []
  for (let i=0; i<count; i++) {
    const r = m.update(ms)
    if (r) reports.push(r)
  }
  return reports
}

test('ignores warmup and measures frame rate and the 95th percentile', () => {
  const m = createMonitor()
  assert.deepEqual(sample(m, 100, 12), [])
  sample(m, 20, 45)
  const [r] = sample(m, 40, 3)
  assert.equal(r.fps, 1000 / (1020/48))
  assert.equal(r.p95, 40)
  assert.equal(r.changed, false)
})

test('auto steps down on sustained slow frames, recovers gradually, resets on blur', () => {
  const m = createMonitor()
  sample(m, 40, 12 + 25)
  assert.equal(m.scale, 1)
  m.restart()
  sample(m, 40, 12 + 25)
  assert.equal(m.scale, 1)
  sample(m, 40, 25)
  assert.equal(m.scale, .85)
  sample(m, 40, 12 + 50)
  assert.equal(m.scale, .7)
  sample(m, 16, 12 + 63*7)
  assert.equal(m.scale, .7)
  sample(m, 16, 63)
  assert.equal(m.scale, .85)
  sample(m, 16, 12 + 63*8)
  assert.equal(m.scale, 1)
})

test('manual scales stay fixed until the mode changes', () => {
  const m = createMonitor()
  for (let [label, scale] of [['High',1],['Balanced',.85],['Low',.7]]) {
    assert.equal(m.nextMode(), label)
    sample(m, 50, 300)
    sample(m, 15, 700)
    assert.equal(m.scale, scale)
  }
  assert.equal(m.nextMode(), 'Auto')
  assert.equal(m.scale, 1)
})
