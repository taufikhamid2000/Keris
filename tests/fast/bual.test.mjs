import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {kindOf, loadBual, reply} = await import('../../jetty/src/bual.js')
const {loadSneak} = await import('../../jetty/src/sneak.js')
const {LINES, OWN, POOLS} = await import('../../jetty/src/tutur.js')
const {MS} = await import('../../jetty/src/words.js')

test('every line of talk has Malay, and named people have words of their own', () => {
  for (const [en, ms] of Object.entries(LINES)) assert.ok(ms && MS[en] === ms, en)
  for (const o of [...Object.values(OWN), ...Object.values(POOLS)]) assert.ok(o.nice.length && o.rude.length)
  const own = new Set()
  for (let i = 0; i < 60; i++) own.add(reply({name:'Mak Jenab, rice seller'}, 0, false, 1))
  assert.ok(own.size > 4 && [...own].some(l => OWN['Mak Jenab'].nice.some(([a]) => a === l)))
})

test('he looks at someone, picks nice or rude, and they remember', async () => {
  const f = await field(loadBual), {p, folk, part, tick, cam} = f
  folk.list.push({who:'jenab', name:'Mak Jenab, rice seller', x:0, y:0, z:-2.5, tall:1.5, m:{group:{visible:true}}})
  const look = () => { cam.position.set(0, 1.5, 2); cam.lookAt(0, 1.1, -2.5); cam.updateMatrixWorld() }
  const frame = (s = 0.05) => { for (let t = 0; t < s; t += 0.05) { p.offer = null; p.acts = []; look(); part.update(p, cam, 0.05) } }
  frame(0.1)
  assert.equal(p.acts.at(-1).who, 'Mak Jenab')
  assert.equal(p.chatty(), true)
  frame()
  assert.deepEqual([p.offer.label, p.acts[0].label], ['Be nice', 'Be rude'])
  p.acts[0].go()
  frame(2)
  assert.equal(folk.said.length, 2)
  assert.equal(part.bual.moods['Mak Jenab'], -1)
  const kept = JSON.parse(JSON.stringify(part.keep()))
  const g = await field(loadBual)
  g.part.recall(kept)
  assert.equal(g.part.bual.moods['Mak Jenab'], -1)
  assert.equal(kindOf({name:'Mamat', tall:1.28}), 'child')
})

test('C crouches on open ground and C again stands him up', async () => {
  const {p, tick} = await field(loadSneak)
  p.press('KeyC')
  tick()
  p.release('KeyC')
  assert.equal(p.mode?.name, 'crouch')
  p.press('KeyW')
  tick(1)
  p.release('KeyW')
  assert.ok(Math.hypot(p.x, p.z) > 0.5 && p.speed < 1.5)
  p.press('KeyC')
  tick()
  p.release('KeyC')
  assert.equal(p.mode, null)
})
