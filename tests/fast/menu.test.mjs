import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {CONTROLS, loadMenu} = await import('../../jetty/src/menu.js')
const {hints} = await import('../../jetty/src/hints.js')
const {keeper, saved} = await import('../../jetty/src/save.js')
const {MS} = await import('../../jetty/src/words.js')
const {icon} = await import('../../jetty/src/icons.js')
const {prefer, taste} = await import('../../jetty/src/taste.js')

const man = () => ({
  x:3, z:4, feet:1, yaw:0.5, heading:2, energy:0.5, health:0.8, pads:[], parts:[], did:new Set(['fish']), mused:new Set([2]),
  tried:{look:0, go:0, sprint:0, up:0, act:0, map:0, whistle:0, down:0}, drop() {}, here:() => ({}), floor:() => 1, hits:() => false
})
const key = code => {
  const e = new window.KeyboardEvent('keydown', {code, cancelable:true, bubbles:true})
  window.dispatchEvent(e)
}
const tab = name => [...document.querySelectorAll('#menu .tabs button')].find(b => b.textContent === name).click(), pick = name => [...document.querySelectorAll('#menu nav button')].find(b => b.firstElementChild.textContent === name).click()
const shown = () => [...document.querySelectorAll('#menu nav button span')].map(b => b.textContent)

test('Esc pauses, the arrows reach every setting and Esc goes back out', () => {
  document.getElementById('menu')?.remove()
  const hero = man(), world = {pitis:7}
  const menu = loadMenu({hero, world, keeper:{save() {}, stop() {}}})
  key('Escape')
  assert.equal(world.halt, true)
  pick('Settings')
  assert.ok(shown().includes('Language'))
  for (let i = 0; i < 2; i++) key('KeyR')
  assert.ok(shown().includes('Sound'))
  const before = taste.loud
  key('ArrowLeft')
  assert.equal(taste.loud, before - 25)
  key('ArrowRight')
  assert.equal(taste.loud, before)
  key('Escape')
  assert.ok(shown().includes('Settings'))
  key('Escape')
  assert.equal(menu.on, false)
})

test('camera shake is on until he turns it off, and stays off', async () => {
  document.getElementById('menu')?.remove()
  assert.equal(taste.shake, 1)
  loadMenu({hero:man(), world:{}, keeper:{save() {}, stop() {}}}).open()
  pick('Settings')
  tab('Screen')
  ;[...document.querySelectorAll('#menu nav button')].find(b => b.textContent.startsWith('Camera shake')).click()
  assert.equal(taste.shake, 0)
  assert.equal((await import('../../jetty/src/taste.js?again')).taste.shake, 0)
  key('Escape')
  key('Escape')
  prefer('shake', 1)
})

test('text size grows every small line at once and is kept', () => {
  document.getElementById('menu')?.remove()
  const late = document.createElement('style')
  late.textContent = '#late{font-size:14px}'
  document.head.append(late)
  loadMenu({hero:man(), world:{}, keeper:{save() {}, stop() {}}}).open()
  pick('Settings')
  tab('Screen')
  const row = () => [...document.querySelectorAll('#menu nav button')].find(b => b.textContent.startsWith('Text size'))
  row().click()
  row().click()
  assert.equal(document.documentElement.style.getPropertyValue('--text'), '1.4')
  assert.equal(localStorage.getItem('keris-text'), '140')
  assert.equal(late.sheet.cssRules[0].style.getPropertyValue('font-size'), 'calc(14px * var(--text,1))')
  row().click()
  assert.equal(taste.text, 100)
  key('Escape')
  key('Escape')
  late.remove()
})

test('a controller opens nothing by itself and drives the whole menu', () => {
  document.getElementById('menu')?.remove()
  const hero = man(), world = {}, frames = [], raf = globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame = f => frames.push(f)
  const pad = {mapping:'standard', axes:[0, 0, 0, 0], buttons:Array.from({length:17}, () => ({pressed:false}))}
  navigator.getGamepads = () => [pad]
  const menu = loadMenu({hero, world, keeper:{save() {}, stop() {}}})
  const run = () => frames.splice(0).forEach(f => f(0))
  const push = i => { pad.buttons[i].pressed = true; run(); pad.buttons[i].pressed = false; run() }
  hero.pause()
  run()
  run()
  push(13)
  push(0)
  assert.ok(shown().includes('Language'))
  push(1)
  assert.ok(!shown().includes('Language'))
  push(1)
  assert.equal(menu.on, false)
  delete navigator.getGamepads
  globalThis.requestAnimationFrame = raf
})

test('the saved game brings back the man, his money and what he has seen', () => {
  const hero = man(), world = {pitis:42, trust:1}
  keeper({hero, world}).save()
  const again = Object.assign(man(), {x:0, z:0, did:new Set(), mused:new Set()}), there = {pitis:10}
  keeper({hero:again, world:there, off:true}).restore(saved())
  assert.deepEqual([again.x, again.z, again.energy, there.pitis], [3, 4, 0.5, 42])
  assert.ok(again.did.has('fish') && again.mused.has(2))
})

test('nothing is saved in the middle of a fight or a fall', () => {
  const hero = man(), k = keeper({hero, world:{pitis:1}})
  hero.mode = {name:'fight'}
  assert.equal(k.save(), false)
  hero.mode = null
  hero.action = {name:'jump'}
  assert.equal(k.save(), false)
})

test('hints come one at a time and stop once he has done it', () => {
  document.getElementById('hint')?.remove()
  localStorage.removeItem('keris-hinted')
  const hero = man(), h = hints(hero), run = s => { for (let i = 0; i < s * 10; i++) h.step(0.1) }
  run(3)
  assert.equal(h.now, 'look')
  hero.tried.look = 1
  run(1)
  assert.equal(h.now, null)
  run(6)
  assert.equal(h.now, 'go')
  hero.tried.go = 2
  run(8)
  assert.equal(h.now, 'today')
  hero.tried.today = 1
  run(8)
  assert.equal(h.now, null)
  assert.equal(localStorage.getItem('keris-hinted'), 'look,go,today')
})

test('every control has a Malay line and every touch picture exists', () => {
  for (const list of Object.values(CONTROLS)) for (const [k, v] of list) {
    assert.ok(MS[v], v)
    if (k[0] === '*') assert.ok(icon(k.slice(1)), k)
  }
})

test('keys pressed while the map is open do nothing once it closes', async () => {
  const {field} = await import('./field.mjs')
  const {loadPeta} = await import('../../jetty/src/peta.js')
  const {p, part, world, tick} = await field(loadPeta)
  let sat = 0
  tick()
  key('Tab')
  assert.equal(world.paper, true)
  for (const k of ['KeyE', 'Space', 'KeyW', 'KeyC']) key(k)
  key('Tab')
  assert.equal(part.peta.on, false)
  p.offer = {go:() => sat++}
  p.step(1 / 60)
  assert.deepEqual([sat, !!p.action, p.keys.size], [0, false, 0])
  key('KeyE')
  p.offer = {go:() => sat++}
  p.step(1 / 60)
  assert.equal(sat, 1)
})
