import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {loadSurat, PAGES} = await import('../../jetty/src/surat.js')
const {TOWN} = await import('../../jetty/src/townsfolk.js')
const {MS} = await import('../../jetty/src/words.js')

test('every page opens beside its keeper, shows Jawi with a reading and closes again', async () => {
  const {p, world, folk, tick} = await field(loadSurat)
  for (const o of PAGES) {
    folk.list = [{name:o.by, x:0, y:0, z:1.5}]
    p.heading = 0
    tick()
    assert.equal(p.offer?.label, 'Read', o.by)
    p.offer.go()
    assert.equal(world.halt, true)
    const text = document.getElementById('surat').textContent
    for (const s of [...o.jawi, o.rumi, o.means]) assert.ok(text.includes(s), s)
    const [ask] = document.querySelectorAll('#surat nav button')
    assert.equal(document.querySelector('#surat .rumi').hidden, true)
    ask.click()
    assert.equal(document.querySelector('#surat .rumi').hidden, false)
    document.querySelector('#surat nav button').click()
    assert.equal(world.halt, false)
  }
})

test('the harbour rule leaves the clerk’s own offer alone, and only the Chinese poem reads left to right', async () => {
  const {p, part, folk, tick} = await field(loadSurat)
  const o = PAGES.find(o => o.aside)
  folk.list = [{name:o.by, x:0, y:0, z:1.5}]
  p.heading = 0
  tick()
  p.offer = {label:'Take the cargo'}
  p.acts = []
  part.update(p)
  assert.equal(p.offer.label, 'Take the cargo')
  assert.equal(p.acts[0].label, 'Read')
  for (const o of PAGES) {
    part.surat.open(o)
    const box = [...document.querySelectorAll('#surat section')].at(-1)
    assert.equal(box.dir, o.script ? 'ltr' : 'rtl')
    assert.equal(box.querySelector('.seal')?.textContent, o.seal)
    part.surat.close()
  }
})

test('every line has Malay and uses only Arabic-script letters in the Jawi', () => {
  for (const o of PAGES) {
    for (const s of [o.ask, o.title, o.means]) if (s) assert.ok(MS[s], s)
    for (const s of [...o.jawi, ...o.seal ? [o.seal] : []]) assert.match(s, o.script ? /^[\u4e00-\u9fff]+$/ : /^[\u0600-\u06ff\u0750-\u077f ]+$/)
  }
  for (const who of ['Gopal, money changer', 'Nakhoda Rahim, captain from Cambay']) assert.ok(TOWN.some(o => o.name === who), who)
})
