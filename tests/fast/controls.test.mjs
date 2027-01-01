import test from 'node:test'
import assert from 'node:assert/strict'
import fc from 'fast-check'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'

const read = path => readFileSync(new URL('../../jetty/' + path, import.meta.url))
const html = read('index.html').toString()
const pose = read('assets/v1/hero/pose.json')

globalThis.FILES = [['hero/pose.json', pose.length, 'test']]
globalThis.fetch = async url => {
  assert.equal(url, 'assets/v1/hero/pose.json?test')
  return new Response(pose)
}

async function controls(t, time) {
  const {window} = new JSDOM(html)
  t.after(() => window.close())
  const {document, navigator} = window
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:navigator})
  Object.assign(globalThis, {document, addEventListener:window.addEventListener.bind(window), matchMedia:() => ({matches:true})})
  window.Element.prototype.setPointerCapture = () => {}
  const {atBench} = await import('./bench.mjs')
  const {player, tick} = await atBench(time)
  const buttons = () => [...document.querySelectorAll('#side button')].filter(b => !b.closest('[hidden]'))
  const labels = () => buttons().map(b => b.getAttribute('aria-label')).sort()
  function tap(label) {
    const b = buttons().find(b => b.getAttribute('aria-label') === label)
    assert.ok(b, 'Missing button ' + label)
    b.onpointerdown({pointerId:1})
    b.onpointerup({pointerId:1})
    tick()
  }
  return {player, tick, tap, labels, document, navigator}
}

const standing = ['Crouch', 'Jump', 'Sit', 'Sprint']
for (const time of ['day', 'evening']) {
  test(time + ' bench shows only available actions and restores movement on Get up', async t => {
    const {player, tap, labels} = await controls(t, time)
    assert.deepEqual(labels(), standing)
    tap('Sit')
    assert.equal(player.mode.name, 'sit')
    assert.deepEqual(labels(), time === 'day' ? ['Get up', 'Watch the sun go down'] : ['Get up'])
    tap('Get up')
    assert.equal(player.mode, null)
    assert.deepEqual(labels(), standing)
    tap('Jump')
    assert.equal(player.action.name, 'jump')
  })
}

test('sitting cancels a held Sprint and prevents stamina loss', async t => {
  const {player, tick, tap, document, labels} = await controls(t)
  const dash = document.getElementById('dash')
  player.press('KeyW')
  dash.onpointerdown({pointerId:2})
  tick()
  assert.equal(player.sprinting, true)
  assert.ok(player.energy < 1)
  tap('Sit')
  dash.onpointerup({pointerId:2})
  player.press('ShiftLeft')
  tick()
  assert.equal(player.sprinting, false)
  assert.equal(player.latched, false)
  assert.equal(player.energy, 1)
  player.release('ShiftLeft')
  for (let i=0; i<40; i++) tick()
  assert.equal(player.mode, null)
  assert.equal(player.sprinting, false)
  assert.ok(labels().includes('Sprint'))
})

test('fight buttons dodge and strike without latching a sprint', async t => {
  const {player, tick, tap, labels} = await controls(t)
  let strikes = 0, dodges = 0, retreat = false
  player.strike = () => strikes++
  player.mode = {name:'fight', step(_, input) {
    if (input.up) dodges++
    retreat = input.run
    return 0
  }}
  tick()
  player.acts = [{label:'Strike', key:'J', go:player.strike}]
  player.ui.draw()
  assert.deepEqual(labels(), ['Dodge', 'Strike'])
  tap('Strike')
  assert.equal(strikes, 1)
  assert.equal(player.latched, false)
  tap('Dodge')
  assert.equal(dodges, 1)
  player.press('ShiftLeft')
  player.press('KeyS')
  tick()
  assert.equal(retreat, true)
  player.release('ShiftLeft')
  player.release('KeyS')
  player.mode = null
  tick()
  assert.deepEqual(labels(), ['Crouch', 'Hit', 'Jump', 'Sit', 'Sprint'])
})

test('repeated bench visits keep touch, Space and gamepad A in sync', async t => {
  const {player, tick, tap, labels, navigator} = await controls(t)
  const pad = {mapping:'standard', axes:[0,0,0,0], buttons:[{pressed:false}]}
  navigator.getGamepads = () => [pad]
  fc.assert(fc.property(fc.array(fc.constantFrom('Get up', 'Space', 'A'), {minLength:1, maxLength:8}), exits => {
    for (const exit of exits) {
      tap('Sit')
      assert.deepEqual(labels(), ['Get up'])
      if (exit === 'Get up') tap(exit)
      else {
        if (exit === 'A') pad.buttons[0].pressed = true
        else player.press('Space')
        tick()
        player.release('Space')
        pad.buttons[0].pressed = false
        tick()
      }
      assert.equal(player.mode, null)
      assert.ok(!player.action)
      assert.deepEqual(labels(), standing)
    }
  }), {seed:1511, numRuns:12})
})
