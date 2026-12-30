import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {loadShop, WARES} = await import('../../jetty/src/shop.js')
const {pieces, tint} = await import('../../jetty/src/dye.js')
const {MS} = await import('../../jetty/src/words.js')

async function stall() {
  document.getElementById('shop')?.remove()
  const f = await field(loadShop)
  f.folk.list.push({who:'devi', name:'Devi', x:0, y:0, z:2, a:Math.PI})
  f.p.heading = f.p.turned = 0
  f.world.pitis = 50
  f.tick()
  return f
}
const row = label => [...document.querySelectorAll('#shop nav button')].find(b => b.querySelector('span').textContent === label)

test('he buys once, wears it for nothing after that and cannot overspend', async () => {
  const {p, part:{shop}, world, folk} = await stall()
  assert.equal(p.offer.label, 'Cloth')
  p.offer.go()
  assert.equal(p.mode.name, 'shop')
  row('Shirt').click()
  row('Night blue songket').click()
  assert.deepEqual([world.pitis, shop.wearing['damak:shirt'], world.fine], [5, 'songket', 1])
  row('As it was').click()
  assert.equal(shop.wearing['damak:shirt'], undefined)
  row('Night blue songket').click()
  assert.equal(world.pitis, 5)
  row('Black').click()
  assert.deepEqual([world.pitis, shop.wearing['damak:shirt']], [5, 'songket'])
  assert.equal(folk.said.length, 2)
  row('Back').click()
  row('Leave').click()
  assert.deepEqual([p.mode, world.halt, world.live], [null, false, false])
})

test('what he bought comes back with the saved game, and another ancestor starts without it', async () => {
  const a = await stall()
  a.part.shop.own.add('damak:shirt:red')
  a.part.shop.wearing['damak:shirt'] = 'red'
  a.part.shop.wearing.hilt = 'gold'
  const kept = a.part.keep(), b = await stall()
  b.part.recall(kept)
  assert.deepEqual(b.part.shop.wearing, {'damak:shirt':'red', hilt:'gold'})
  assert.ok(b.part.shop.own.has('damak:shirt:red'))
  b.p.parts.push({heirs:{holder:'som'}})
  b.part.shop.open()
  row('Shirt').click()
  assert.match(row('Madder red').textContent, /pitis/)
  row('Back').click()
  row('Leave').click()
})

test('his shirt, sarong and headcloth are found on the model', async () => {
  const {p} = await stall(), found = pieces(p.hero.meshes)
  assert.ok(found.shirt.length && found.sarong.length && found.head.length)
})

test('dyeing changes the cloth, keeps the gold thread and the folds', () => {
  const px = new Uint8ClampedArray(64 * 4)
  for (let i = 0; i < 64; i++) px.set(i === 8 ? [200, 160, 70, 255] : i % 4 === 1 ? [60, 25, 22, 255] : [120, 50, 44, 255], i * 4)
  tint(px, 8, 8, [40, 60, 120])
  const at = i => [...px.slice(i * 4, i * 4 + 3)]
  assert.deepEqual(at(0), [40, 60, 120])
  assert.ok(at(1)[2] < 65 && at(1)[2] > 55)
  assert.deepEqual(at(8), [200, 160, 70])
})

test('every ware has a price and a Malay name', () => {
  for (const {name, list} of Object.values(WARES)) {
    assert.ok(MS[name], name)
    for (const w of list) assert.ok(w.price > 0 && MS[w.name], w.name)
  }
})
