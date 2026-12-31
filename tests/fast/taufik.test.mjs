import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {loadTaufik} = await import('../../jetty/src/taufik.js')
const {loadHero} = await import('../../jetty/src/hero.js')
const {airy} = await import('../../jetty/src/denah.js')
const {LINE} = await import('../../jetty/src/now.js')
const renderer = {getRenderTarget:() => null, setRenderTarget() {}, compileAsync:async () => {}, initTexture() {}}

test('Taufik wears jeans and a shirt, and the ancestor keeps his own clothes', async () => {
  const was = (await loadHero(renderer)).meshes.map(m => m.geometry.index.count)
  const man = await loadTaufik(renderer), jeans = man.meshes.find(m => m.name === 'jeans')
  assert.equal(LINE[0][0], 'Taufik')
  assert.ok(!man.meshes.some(m => /^(gear|keris)/.test(m.name)))
  assert.ok(jeans.geometry.index.count > 3000)
  const {position:P, skinWeight:W} = jeans.geometry.attributes
  for (let i = 0; i < P.count; i += 7) {
    assert.ok([P.getX(i), P.getY(i), P.getZ(i)].every(Number.isFinite))
    assert.ok(Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) - 1) < 1e-4)
  }
  assert.deepEqual((await loadHero(renderer)).meshes.map(m => m.geometry.index.count), was)
})

test('the camera in 2026 stays out of walls and tall furniture', () => {
  assert.ok(airy(0, 1.6, 0, false, false))
  assert.ok(!airy(0, 1.6, 2.3, false, false), 'study wall')
  assert.ok(!airy(1.4, 1.6, 2.23, false, false), 'shut door')
  assert.ok(airy(1.4, 1.6, 2.23, true, false), 'open door')
  assert.ok(!airy(5.3, 1.6, -0.5, true, true), 'fridge')
  assert.ok(airy(1, 0.6, 13, true, true), 'yard')
  assert.ok(!airy(0, -1.1, 13, true, true), 'under the ground')
})
