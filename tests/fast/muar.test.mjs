import test from 'node:test'
import assert from 'node:assert/strict'
import {sea} from './afloat.mjs'
const {PORTS} = await import('../../jetty/src/berths.js')
const {deep, fend, keelOf, toWorld} = await import('../../jetty/src/float.js')
const {height, mapped, shoreline} = await import('../../jetty/src/map.js')
const {HOMES, PEOPLE} = await import('../../jetty/src/muar.js')
const {HOUSES} = await import('../../jetty/src/plan.js')
const {MS} = await import('../../jetty/src/words.js')
const {LANCARAN, PENJAJAP, shape} = await import('../../jetty/src/vessel.js')
const {quote} = await import('../../jetty/src/trade.js')
const muar = PORTS.find(p => p.id === 'muar')

test('Muar has a deep berth, dry ground, every house and lines in both languages', () => {
  for (const k of [LANCARAN, PENJAJAP]) for (const q of keelOf(k, shape(k))) assert.ok(deep(...toWorld({...muar.berth, hd:0}, 0, q.z)) > q.need, k.name + ' aground at ' + q.z)
  assert.ok(height(muar.x, muar.z0 + 0.3, true) > -0.6 && height(muar.x, muar.z0 - 8, true) > 0.8)
  assert.equal(HOUSES.filter(h => h.x > 1100).length, HOMES.length)
  for (const {name, at, lines} of PEOPLE) {
    if (at.xz && at.y === undefined) assert.ok(shoreline(...at.xz) > 4 && mapped(...at.xz, 10), name)
    for (const line of [name, ...lines]) assert.ok(MS[line], line)
  }
})

test('he sails there from Hilir without help, ties up and finds its own prices and work', async () => {
  for (const n of [2, 7]) {
    const {kapal, battle, dock, tick, b, p, world} = await sea(n), wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
    Object.assign(b, {x:470, z:60, hd:-1.6, up:true})
    let t = 0
    const way = [[1000, 40], [1200, -30], [muar.berth.x + 14, -95]]
    assert.ok(tick(420, () => {
      t += 1 / 60
      battle.pack.length = 0
      const [x, z] = way[0], to = Math.atan2(-(x - b.x), -(z - b.z))
      p.stickX = Math.max(-1, Math.min(1, -wrap(to - b.hd) * 2))
      p.stickZ = 1
      b.up = way.length > 1
      if (Math.hypot(x - b.x, z - b.z) < 22) way.shift()
      return !way.length
    }), 'stuck at ' + b.x + ' ' + b.z)
    assert.ok(t > 70, 'a longer voyage: ' + t)
    p.stickX = p.stickZ = 0
    Object.assign(b, muar.berth, {port:'muar', speed:0})
    p.mode = p.action = null
    world.pitis = 50
    dock.open('muar')
    const box = [...document.querySelectorAll('#dock')].at(-1), rows = () => [...box.querySelectorAll('nav button span')].map(o => o.textContent)
    assert.ok(rows().includes('Buy and sell') && rows().includes('Carry cargo for pay') && !rows().includes('Hunt sea robbers'))
    dock.close()
    assert.ok(quote('muar', 'gaharu', 3).buy < quote('china', 'gaharu', 3).sell)
  }
})
