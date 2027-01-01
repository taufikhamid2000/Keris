import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {bind, keyName, usual} = await import('../../jetty/src/keys.js')
const {CONTROLS, loadMenu} = await import('../../jetty/src/menu.js')
const {hints} = await import('../../jetty/src/hints.js')
const {loadPeta} = await import('../../jetty/src/peta.js')
const {say} = await import('../../jetty/src/words.js')

const send = (code, type = 'keydown', more) => {
  const e = new window.KeyboardEvent(type, {code, cancelable:true, bubbles:true, ...more})
  window.dispatchEvent(e)
  return e
}
const rows = () => [...document.querySelectorAll('#menu nav button')], row = label => rows().find(b => b.querySelector('span').textContent === label)
const value = label => row(label).querySelector('em').textContent, foot = () => document.querySelector('#menu p:last-child').textContent
const {p, part, world, tick} = await field(loadPeta)
tick()
const menu = loadMenu({hero:p, world, keeper:{save() {}, stop() {}}})
const tab = name => [...document.querySelectorAll('#menu .tabs button')].find(b => b.textContent === name).click()
const page = () => {
  menu.open()
  row('Settings').click()
  tab('Controls')
  row('Change keys').click()
}
const leave = () => { while (menu.on) send('Escape') }

test('a new key does the job, the old one stops, and a taken key swaps', () => {
  page()
  row('Block').click()
  assert.equal(value('Block'), 'Press a key')
  send('Enter', 'keydown', {repeat:true})
  assert.equal(value('Block'), 'Press a key')
  send('KeyQ')
  assert.deepEqual([value('Block'), value('Eat or drink'), foot()], ['Q', 'L', 'Eat or drink moved to L.'])
  leave()
  send('KeyQ')
  assert.ok(p.keys.has('KeyL'))
  send('KeyQ', 'keyup')
  tick()
  assert.ok(!p.keys.has('KeyL'))
  send('KeyL')
  assert.ok(!p.keys.has('KeyL'))
  usual()
})

test('Esc and browser keys can never be taken, and Esc only cancels', () => {
  page()
  row('Strike, or fire the ship’s guns').click()
  send('ControlLeft')
  send('F5')
  assert.match(foot(), /can’t be used/)
  send('Escape')
  assert.equal(value('Strike, or fire the ship’s guns'), 'J')
  assert.ok(row('Block'))
  leave()
  assert.equal(bind('KeyJ', 'Escape'), null)
})

test('arrows, Enter and Esc still drive the menu when the game uses them', () => {
  bind('KeyJ', 'ArrowDown')
  bind('KeyL', 'Enter')
  bind('KeyE', 'KeyW')
  menu.open()
  for (let i = 0; i < 6 && document.querySelector('#menu .at span').textContent !== 'Settings'; i++) send('ArrowDown')
  assert.equal(document.querySelector('#menu .at span').textContent, 'Settings')
  send('Enter')
  assert.ok(row('Language'))
  leave()
  usual()
})

test('the controls list, hints, prompts, tips and map show the new keys', () => {
  bind('KeyE', 'KeyX')
  bind('KeyW', 'KeyI')
  bind('Tab', 'KeyO')
  bind('Space', 'ShiftRight')
  p.offer = {label:'Talk', go() {}}
  p.acts = [{label:'Skip', key:'X', go() {}}]
  p.ui.draw()
  assert.equal(document.getElementById('keys').textContent, 'X TalkE Skip')
  assert.equal(say('W A S D ride · Shift gallop · Space hop'), 'I A S D ride · Space gallop · Shift hop')
  p.tried.look = 1
  const h = hints(p)
  for (let i = 0; i < 40; i++) h.step(0.1)
  assert.equal(h.now, 'go')
  assert.equal(document.querySelector('#hint b').textContent, 'I A S D')
  menu.open()
  row('Settings').click()
  tab('Controls')
  row('See the controls').click()
  const list = [...document.querySelectorAll('#menu dt')].map(e => e.textContent)
  assert.equal(list.length, CONTROLS.keys.length)
  assert.deepEqual([list[0], list[2], list[3], list[4]], ['I A S D', 'Space', 'Shift', 'X'])
  leave()
  send('KeyO')
  assert.equal(part.peta.on, true)
  assert.equal(document.querySelector('#map .do b').textContent, 'O')
  send('KeyO')
  assert.equal(part.peta.on, false)
  usual()
})

test('keys are kept, reset puts them back and a broken save is ignored', async () => {
  bind('KeyJ', 'KeyX')
  bind('KeyL', 'KeyJ')
  assert.equal((await import('../../jetty/src/keys.js?two')).keyName('KeyL'), 'J')
  page()
  row('Put the usual keys back').click()
  assert.deepEqual([value('Block'), keyName('J'), localStorage.getItem('keris-keys')], ['L', 'J', null])
  leave()
  for (const bad of ['{', '{"KeyJ":"KeyX"}', '{"KeyJ":"Escape","Escape":"KeyJ"}', '7', '{"KeyJ":"KeyX","KeyX":"KeyX"}']) {
    localStorage.setItem('keris-keys', bad)
    assert.equal((await import('../../jetty/src/keys.js?' + encodeURIComponent(bad))).keyName('KeyJ'), 'J', bad)
  }
  localStorage.removeItem('keris-keys')
})
