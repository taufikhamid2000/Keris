import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {bubble} = await import('../../jetty/src/bubble.js')

test('somebody without a name can still speak', () => {
  const voice = bubble()
  assert.ok(voice.say({x:0, y:0, z:0}, 'Ow! Who threw that?') > 0)
  assert.match(document.getElementById('bubble').textContent, /Who threw that/)
})

test('a bubble moves below a place name instead of covering it', async () => {
  const THREE = await import('three'), voice = bubble(), cam = new THREE.PerspectiveCamera(48, 2, 0.1, 220), sign = document.createElement('div')
  sign.id = 'place'
  sign.getBoundingClientRect = () => ({left:300, right:560, top:58, bottom:100, width:260})
  document.body.append(sign)
  cam.updateMatrixWorld()
  const top = () => +[...document.querySelectorAll('#bubble')].at(-1).style.transform.match(/,\s*(-?\d+)px/)[1]
  voice.say({x:0, y:3, z:-5}, 'We are here.')
  sign.style.opacity = 0
  voice.step(cam, 0.01)
  assert.ok(top() < 100)
  sign.style.opacity = 1
  voice.step(cam, 0.01)
  assert.ok(top() >= 106)
  sign.remove()
})
