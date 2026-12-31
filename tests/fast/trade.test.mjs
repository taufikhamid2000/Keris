import test from 'node:test'
import assert from 'node:assert/strict'
import './field.mjs'
const {GOODS, MARKETS, best, buy, freight, lose, newHold, price, quote, sell, settle, used} = await import('../../jetty/src/trade.js')
const ids = Object.keys(MARKETS), DAYS = 40

test('nobody can buy and sell in one place for a profit', () => {
  for (const id of ids) for (const good in GOODS) for (let day = 0; day < DAYS; day++) for (const drift of [-20, 0, 20]) {
    const q = quote(id, good, day, drift)
    if (q?.buy) assert.ok(q.buy > q.sell, `${good} at ${id} on day ${day}`)
  }
  const h = newHold()
  let purse = 200
  for (let i = 0; i < 40; i++) for (const go of [buy, buy, sell, sell]) purse += go(h, 'upeh', 'pepper', 3, purse).pay ?? 0
  assert.ok(purse < 200)
})

test('every cargo earns something on its best run, dear cargo earns more', () => {
  const gain = {}
  for (const good in GOODS) {
    const {from: [a], to: [b]} = best(good)
    assert.ok(a && b, good + ' is sold and wanted somewhere')
    for (let day = 0; day < DAYS; day++) {
      const h = newHold()
      let purse = 1000
      for (let i = 0; i < 12; i++) purse += buy(h, a, good, day, purse).pay
      assert.equal(buy(h, a, good, day, purse).no, 'The hold is full.')
      for (let i = 0; i < 12; i++) purse += sell(h, b, good, day).pay
      assert.equal(used(h), 0)
      gain[good] = (gain[good] ?? 0) + (purse - 1000) / DAYS
    }
    assert.ok(gain[good] > 6, `${good} earns ${gain[good]}`)
  }
  assert.ok(gain.clove > gain.pepper && gain.pepper > gain.rice)
})

test('prices move when he floods a market and settle again', () => {
  const h = newHold(), before = price(h, 'cambay', 'clove', 1).sell
  h.goods.clove = 12
  for (let i = 0; i < 12; i++) sell(h, 'cambay', 'clove', 1)
  assert.ok(price(h, 'cambay', 'clove', 1).sell < before * 0.85)
  for (let i = 0; i < 2000; i++) settle(h, 1)
  assert.equal(price(h, 'cambay', 'clove', 1).sell, before)
})

test('paid work fits the first hold, and robbers take the share they should', () => {
  for (const id of ['upeh', 'hilir', 'muar']) for (let day = 0; day < DAYS; day++) for (const f of freight(id, day)) assert.ok(f.n <= 8 && f.pay >= 16 && f.pay <= (id === 'muar' || f.to === 'muar' ? 45 : 34) && f.to !== id && GOODS[f.what] && MARKETS[f.to])
  assert.deepEqual(freight('java', 1), [])
  const h = {...newHold(), goods:{rice:5, clove:1}, paid:{rice:4, clove:16}}
  assert.deepEqual(lose(h, 0.5), {rice:3, clove:1})
  assert.deepEqual(h.goods, {rice:2})
})

const {asks, carried} = await import('../../jetty/src/trade.js')

test('songket helps cloth sell, but never opens a loop, and no pairing swamps the economy', () => {
  for (const id of ids) for (let day = 0; day < DAYS; day++) for (const drift of [-20, 0, 20]) {
    const q = quote(id, 'cloth', day, drift)
    if (q?.buy) assert.ok(asks(q, 'cloth', true) < q.buy)
    if (q) assert.ok(asks(q, 'cloth', true) <= q.sell * 1.05 + 0.5 && asks(q, 'pepper', true) === q.sell)
  }
  const gain = {}
  for (const fine of [false, true]) for (const good in GOODS) {
    const {from: [a], to: [b]} = best(good)
    let sum = 0
    for (let day = 0; day < DAYS; day++) {
      const h = newHold()
      for (let i = 0; i < 12; i++) sum += buy(h, a, good, day, 1e4).pay
      for (let i = 0; i < 12; i++) sum += sell(h, b, good, day, fine).pay
    }
    gain[good + +fine] = sum / DAYS
  }
  assert.ok(gain.cloth1 > gain.cloth0 + 4, JSON.stringify(gain))
  assert.ok(gain.cloth1 < gain.clove0, 'cloves still pay best ' + JSON.stringify(gain))
  for (let pay = 16; pay < 35; pay++) assert.ok(carried({pay}, true) > pay && carried({pay}, true) <= pay + 4)
})
