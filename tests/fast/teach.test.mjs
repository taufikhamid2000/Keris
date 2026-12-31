import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {say, teach} from '../../jetty/src/words.js'

const TIPS = ['Drop down. C to crouch', 'W S row · A D turn · Shift harder', 'W A S D ride · Shift gallop · Space hop', 'W A S D ride · Shift faster', 'C dives, Space comes up or climbs out, Shift swims faster', 'C lets him go']

test('tips name the controller while he plays with one, and the keys again after a key press', async () => {
  const {p} = await field(async () => ({update() {}}))
  const pad = {mapping:'standard', axes:[0.9, 0, 0, 0], buttons:Array.from({length:17}, () => ({pressed:false}))}
  navigator.getGamepads = () => [pad]
  p.step(0.02)
  assert.equal(teach.pad, true)
  for (const t of TIPS) assert.doesNotMatch(say(t), /Shift|Space|\bC\b|W A|W S/)
  pad.axes[0] = 0
  window.dispatchEvent(Object.assign(new window.Event('keydown'), {code:'KeyW'}))
  p.step(0.02)
  assert.equal(teach.pad, false)
  assert.match(say(TIPS[2]), /Shift/)
  delete navigator.getGamepads
})
