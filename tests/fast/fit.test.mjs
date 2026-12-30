import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {body, loadFit, START} = await import('../../jetty/src/fit.js')
const {sculptor} = await import('../../jetty/src/physique.js')

test('repeating one exercise all day gives less and less, and a new day starts fresh', () => {
  const b = body(START.damak), first = b.train('climb', 'strength', 1)
  for (let i = 0; i < 9; i++) b.train('climb', 'strength', 1)
  const tired = b.train('climb', 'strength', 1)
  assert.ok(tired < first / 5)
  b.day(false)
  assert.ok(b.train('climb', 'strength', 1) > first * 0.8)
})

test('fish helps strength grow, and eating when full only makes him heavier', () => {
  const plain = body(START.damak), fed = body(START.damak)
  fed.eat(0.4, 'siakap', false)
  assert.ok(fed.train('work', 'strength', 1) > plain.train('work', 'strength', 1))
  const fat = plain.fat
  plain.eat(0.4, 'mango', false)
  assert.equal(plain.fat, fat)
  plain.eat(0.4, 'mango', true)
  assert.ok(plain.fat > fat)
})

test('fitness fades only when asked, starts on day four and stops at three quarters', () => {
  const b = body(START.wan), top = b.strength
  for (let i = 0; i < 40; i++) b.day(false)
  assert.equal(b.strength, top)
  const c = body(START.wan)
  for (let i = 0; i < 3; i++) c.day(true)
  assert.equal(c.strength, top)
  for (let i = 0; i < 90; i++) c.day(true)
  assert.equal(c.strength, top * 0.75)
  assert.ok(c.train('work', 'strength', 0.1) > body({...START.wan, strength:top * 0.75}).train('work', 'strength', 0.1) * 1.9)
})

test('running builds stamina, V slows time until focus runs out, and it all saves', async () => {
  const {p, part, tick} = await field(loadFit)
  tick(1)
  const {fit} = part, before = fit.me().stamina
  p.press('KeyW')
  p.press('ShiftLeft')
  tick(3)
  p.release('KeyW')
  p.release('ShiftLeft')
  assert.ok(fit.me().stamina > before)
  p.mode = null
  window.dispatchEvent(new window.KeyboardEvent('keydown', {code:'KeyV'}))
  tick(0.1)
  assert.equal(p.slow, 0.4)
  tick(4)
  assert.equal(p.slow, 1)
  const kept = JSON.parse(JSON.stringify(part.keep())), stamina = fit.me().stamina
  fit.me().stamina = 1
  part.recall(kept)
  assert.equal(fit.me().stamina, stamina)
})

test('muscle and fat change his shape and going back restores it exactly', async () => {
  const {p} = await field(loadFit), {meshes} = p.hero, shape = sculptor(p.hero, true), skin = meshes.find(m => /^clothes/.test(m.name)).geometry.attributes.position, before = skin.array.slice()
  shape(1, 0)
  assert.ok(skin.array.some((v, i) => Math.abs(v - before[i]) > 0.008))
  assert.ok(skin.array.every((v, i) => Math.abs(v - before[i]) < 0.09))
  shape(0, 0)
  assert.ok(skin.array.every((v, i) => Math.abs(v - before[i]) < 1e-6))
})
