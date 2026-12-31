import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {prefer} = await import('../../jetty/src/taste.js')
const {p, tick} = await field(async () => ({update() {}}))
const draw = (n, each) => { for (let i = 0; i < n; i++) tick(1 / 60), each?.(), p.ui.draw() }
const tap = code => { p.press(code); draw(1); p.release(code); draw(1) }
const pad = {mapping:'standard', axes:[0, 0, 0, 0], buttons:Array.from({length:17}, () => ({pressed:false}))}
const push = (b, each) => { pad.buttons[b].pressed = true; draw(2, each); pad.buttons[b].pressed = false; draw(2, each) }

test('holding is the rule until he asks for taps', () => {
  p.press('KeyW')
  tap('ShiftLeft')
  assert.equal(p.keys.has('ShiftLeft'), false)
  p.drop()
})

test('one tap keeps him running, a second or standing still ends it', () => {
  prefer('tap', 1)
  p.press('KeyW')
  tap('ShiftLeft')
  draw(30)
  assert.equal(p.sprinting, true)
  tap('ShiftLeft')
  assert.equal(p.sprinting, false)
  tap('ShiftLeft')
  p.release('KeyW')
  draw(120)
  assert.equal(p.keys.size, 0)
})

test('a tap keeps the block up only for the fight', () => {
  p.mode = {name:'fight', step:() => 0}
  tap('KeyL')
  assert.ok(p.keys.has('KeyL'))
  tap('KeyL')
  assert.ok(!p.keys.has('KeyL'))
  tap('Block')
  assert.ok(p.keys.has('Block'))
  p.mode = null
  draw(120)
  assert.equal(p.keys.size, 0)
})

test('long work stays gripped after a tap and a plain action does not', () => {
  let went = 0
  const offer = hold => () => p.offer = {label:'Pound', hold, go() { went++ }}
  draw(1, offer(true))
  p.press('KeyE')
  draw(2, offer(true))
  p.release('KeyE')
  draw(5, offer(true))
  assert.equal(p.gripped, true)
  p.press('KeyE')
  draw(2, offer(true))
  p.release('KeyE')
  draw(2, offer(true))
  assert.deepEqual([p.gripped, went], [false, 1])
  draw(1, offer(false))
  p.press('KeyE')
  draw(1, offer(false))
  p.release('KeyE')
  draw(2, offer(false))
  assert.deepEqual([p.gripped, went], [false, 2])
})

test('a controller button stays down after one press', () => {
  navigator.getGamepads = () => [pad]
  p.mode = {name:'fight', step:() => 0}
  push(5)
  assert.equal(p.pads[5], true)
  push(5)
  assert.equal(p.pads[5], false)
  p.mode = null
  pad.axes[1] = -1
  push(7)
  assert.equal(p.sprinting, true)
  push(7)
  assert.equal(p.sprinting, false)
  delete navigator.getGamepads
  prefer('tap', 0)
})
