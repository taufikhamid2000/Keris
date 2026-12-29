import test from 'node:test'
import assert from 'node:assert/strict'

test('a tap locks landscape without full screen and tries again after a refusal', async () => {
  const taps = new Set(), locks = []
  let refuse = 1
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{userAgent:'', language:'en', maxTouchPoints:5}})
  Object.assign(globalThis, {
    matchMedia:() => ({matches:false}),
    document:{fullscreenElement:null, documentElement:{requestFullscreen:async () => { throw new Error('refused') }}},
    screen:{orientation:{lock:async to => { locks.push(to); if (refuse-- > 0) throw new Error('refused') }}},
    addEventListener:(_, f) => taps.add(f), removeEventListener:(_, f) => taps.delete(f),
  })
  const {onTap} = await import('../../jetty/src/wide.js')
  const tap = async () => { for (const f of [...taps]) await f({target:{}}) }
  onTap()
  await tap()
  assert.equal(taps.size, 1)
  await tap()
  assert.deepEqual(locks, ['landscape', 'landscape'])
  assert.equal(taps.size, 0)
  refuse = Infinity
  onTap()
  for (let i = 0; i < 9; i++) await tap()
  assert.equal(locks.length, 7)
})
