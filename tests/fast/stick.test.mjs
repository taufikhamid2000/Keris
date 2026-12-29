import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'

test('the stick stays where the thumb landed, however far it is pushed', async t => {
  const {window} = new JSDOM(readFileSync(new URL('../../jetty/index.html', import.meta.url)))
  t.after(() => window.close())
  const {document} = window
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:window.navigator})
  Object.assign(globalThis, {document, innerWidth:844, addEventListener:window.addEventListener.bind(window), matchMedia:() => ({matches:true}), FILES:[]})
  const {touch} = await import('../../jetty/src/touch.js')
  const canvas = document.createElement('canvas'), p = {look() {}, press() {}, release() {}}, stick = document.getElementById('stick')
  canvas.setPointerCapture = () => {}
  touch(p, canvas)
  const send = (type, x, y) => canvas.dispatchEvent(Object.assign(new window.Event(type), {pointerId:1, pointerType:'touch', clientX:x, clientY:y}))
  send('pointerdown', 120, 250)
  const home = stick.style.transform
  for (const [x, y] of [[120, 200], [120, 60], [330, 60], [120, 20]]) {
    send('pointermove', x, y)
    assert.equal(stick.style.transform, home)
    assert.ok(Math.hypot(p.stickX, p.stickZ) > 0.9)
  }
  assert.ok(p.stickZ > 0.99)
  send('pointermove', 120, 300)
  assert.ok(p.stickZ < -0.9, 'pulling back turns him round at once')
  send('pointerup', 120, 300)
  assert.equal(p.stickZ, 0)
  send('pointerdown', 200, 280)
  assert.notEqual(stick.style.transform, home)
})
