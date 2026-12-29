import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.FILES = []
Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{userAgent:'', language:'en'}})
const {behind} = await import('../../jetty/src/camera.js')
const {PI} = Math
const run = over => ({yaw:0, heading:PI + PI / 2, speed:4, mode:null, action:null, looked:3, mount:0, ...over})

test('the view swings behind him when he runs to one side', () => {
  const p = run()
  for (let i = 0; i < 300; i++) p.yaw += behind(p, 1 / 60)
  assert.ok(Math.abs(p.yaw - PI / 2) < 0.02, String(p.yaw))
})
test('it waits after a look and leaves other moments alone', () => {
  for (const over of [{looked:1}, {speed:0}, {heading:0}, {mode:{name:'fight'}}, {mode:{name:'now'}}, {action:{name:'jump'}}]) assert.equal(behind(run(over), 1 / 60), 0, JSON.stringify(over))
  assert.ok(behind(run({mode:{name:'ride'}, speed:0, mount:6, looked:1}), 1 / 60) > 0)
})
