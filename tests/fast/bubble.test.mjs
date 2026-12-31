import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {bubble} = await import('../../jetty/src/bubble.js')

test('somebody without a name can still speak', () => {
  const voice = bubble()
  assert.ok(voice.say({x:0, y:0, z:0}, 'Ow! Who threw that?') > 0)
  assert.match(document.getElementById('bubble').textContent, /Who threw that/)
})
