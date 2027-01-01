import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {END, arrest, fineOf} = await import('../../jetty/src/penjara.js')
const {LOCKUP} = await import('../../jetty/src/lockup.js')

function caught(pitis = 30) {
  LOCKUP.officer = {name:'Hang Wan', x:0, z:0}
  const guard = {x:1, z:0, y:0}, world = {pitis, trust:2}, black = {style:{}}, said = [], asked = []
  const guards = {list:[guard], place() {}}, folk = {hail:(n, l) => said.push(l)}
  const prison = arrest({world, folk, guards, black, rest:null, calm() {}, trouble:(...a) => asked.push(a)})
  const h = {x:0, z:0, feet:0, heading:0, energy:1, health:1, acts:[], parts:[], floor:() => 0, tell() {}, strike() { h.fought = true }}
  prison.seize(h, 2, 'throw')
  const run = (s, input = {}) => { for (let t = 0; t < s; t += 0.05) { h.acts = []; h.mode?.step(h, input, 0.05); prison.step(h, 0.05) } prison.choices(h) }
  return {prison, h, black, world, said, asked, run}
}

test('pressing again and again in time breaks him free and into a fight', () => {
  const {prison, h, run} = caught()
  for (let i = 0; i < 4; i++) { run(0.1); h.offer.go() }
  run(0.1)
  assert.deepEqual([h.mode, h.fought, prison.jailed, prison.safe], [null, true, false, true])
})

test('if he does not, he goes to the cell, and the fine or the wall gets him out', () => {
  const a = caught()
  a.run(END + 2)
  assert.deepEqual([a.h.mode, a.prison.jailed, a.h.acts.length], [null, true, 2])
  assert.equal(+a.black.style.opacity, 0, 'he can see the cell')
  a.h.acts[0].go()
  assert.deepEqual([a.world.pitis, a.prison.jailed], [30 - fineOf(2), false])
  const b = caught(0)
  b.run(END + 2)
  b.h.acts[0].go()
  assert.equal(b.prison.jailed, true)
  assert.deepEqual(JSON.parse(JSON.stringify(b.prison.keep())), {jail:{fine:10}})
  b.h.x += 20
  b.run(8)
  assert.deepEqual([b.prison.jailed, b.asked], [false, [[2, 'escape']]])
})
