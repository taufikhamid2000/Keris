import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const none = async () => ({groups:[], see:[], update() {}})

test('nothing kept on the player hides one of his moves', async () => {
  const {p} = await field(none), hidden = []
  for (let k = Object.getPrototypeOf(p); k !== Object.prototype; k = Object.getPrototypeOf(k)) hidden.push(...Object.getOwnPropertyNames(k).filter(n => n !== 'constructor' && Object.hasOwn(p, n)))
  assert.deepEqual(hidden, [])
})

test('he pulls himself up onto a wall and stands on top', async () => {
  const wall = {x:0, z:3, hx:2, hz:1, a:0, y0:0, y1:1.7}, {p, tick} = await field(none, {boxes:[wall]})
  Object.assign(p, {yaw:Math.PI, heading:0, turned:0})
  p.press('KeyW')
  tick(0.6)
  p.press('Space')
  p.release('Space')
  tick(0.2)
  p.release('KeyW')
  tick(2)
  assert.ok(p.feet > 1.6, 'he is at ' + p.feet)
})
