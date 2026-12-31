import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {captions, SAID} = await import('../../jetty/src/captions.js')
const {prefer} = await import('../../jetty/src/taste.js')
const {MS} = await import('../../jetty/src/words.js')
const step = captions(), text = () => document.getElementById('heard').textContent

test('captions stay away until asked for, name the sound and fade', () => {
  step(['boom'], 0.1)
  assert.equal(text(), '')
  prefer('captions', 1)
  step(['boom', {cue:'drum', pan:0.4}, 'hit'], 0.1)
  assert.equal(text(), '[A cannon fires][The masjid drum]')
  step(['gong'], 0.1)
  assert.equal(text(), '[The masjid drum][A gong]')
  step([], 3)
  assert.equal(text(), '')
  prefer('captions', 0)
})

test('every caption has a Malay line', () => {
  for (const line of Object.values(SAID)) assert.ok(MS[line], line)
})

test('a system that asks for less motion starts with the shake off, unless he chose', async () => {
  const {matchMedia} = globalThis
  localStorage.removeItem('keris-shake')
  globalThis.matchMedia = () => ({matches:true})
  assert.equal((await import('../../jetty/src/taste.js?still')).taste.shake, 0)
  localStorage.setItem('keris-shake', '1')
  assert.equal((await import('../../jetty/src/taste.js?chosen')).taste.shake, 1)
  globalThis.matchMedia = matchMedia
})
