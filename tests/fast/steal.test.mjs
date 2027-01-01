import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {field} from './field.mjs'
const {loadHands} = await import('../../jetty/src/hands.js')
const {loadFishing} = await import('../../jetty/src/fish.js')
const {loadCooking} = await import('../../jetty/src/cook.js')
const {keeper, saved} = await import('../../jetty/src/save.js')
const {MS} = await import('../../jetty/src/words.js')

const OWN = 'You stole that from me. I won’t pay for it.', BACK = 'Give me that. And don’t come back today.', MAN = 'You took from me. I want nothing from you.', GOODS = 'I know where you got that. Keep it.', SHOUT = 'I heard the shout. I want nothing from you now.'
const BUYS = {mango:2, coconut:1}
const person = (who, x, z = 200) => ({who, name:who, x, z, y:0, town:true, buys:BUYS, circle:{}, m:{group:{visible:true}}})
const setup = async () => {
  const bunga = person('bunga', 200), wak = person('wak', 206), kassim = person('kassim', 212), edge = person('edge', 185), lim = person('lim', 216)
  const people = [bunga, wak, kassim, edge, lim]
  const f = await field(async o => {
    o.S.kit.goods.basket = [{geo:new THREE.BoxGeometry(), mat:new THREE.MeshStandardMaterial()}]
    const parts = [await loadHands(o), await loadFishing(o), await loadCooking(o)]
    return {hands:parts[0].hands, update:(...a) => parts.forEach(p => p.update(...a))}
  }, {x:200, z:201, also:[{rakyat:{people:people.map(p => ({p}))}}]})
  const {p, part:{hands}, folk, world, tick} = f
  folk.list.push(bunga, wak)
  tick()
  const press = label => {
    const a = p.acts.find(a => a.label === label)
    assert.ok(a, `${label} is offered`)
    a.go()
  }
  const to = q => {
    for (const o of people) if (!folk.list.includes(o)) folk.list.push(o)
    Object.assign(p, {x:q.x, z:q.z + 1, feet:0, heading:Math.PI, turned:Math.PI, yaw:0})
    tick()
  }
  const steal = () => {
    Object.assign(p, {x:200, z:201, feet:0, heading:Math.PI, turned:Math.PI, yaw:0})
    const o = hands.make('mango', 200, 0.3, 200.4, {price:1, seller:'bunga'})
    tick()
    press('Steal')
    tick(0.7)
    assert.equal(hands.held, o)
    return o
  }
  const sell = () => {
    assert.match(p.offer?.label ?? '', /^Sell/)
    p.offer.go()
  }
  return {...f, hands, people, bunga, wak, kassim, edge, lim, press, to, steal, sell, last:() => folk.said.at(-1)}
}

test('those who heard the shout refuse the stolen mango, a stranger takes it', async () => {
  const {hands, world, to, steal, sell, press, last, tick, bunga, wak, kassim, edge, lim} = await setup(), o = steal()
  for (const [q, line] of [[bunga, OWN], [wak, GOODS], [kassim, GOODS], [edge, GOODS]]) for (const go of q === bunga ? [sell] : [sell, () => press('Share')]) {
    to(q)
    go()
    assert.equal(last(), line, q.who)
    assert.equal(hands.held, o)
  }
  assert.equal(world.pitis, 10)
  assert.ok(!world.trust)
  to(lim)
  sell()
  assert.equal(world.pitis, 12)
  assert.equal(hands.held, null)
  steal()
  to(lim)
  press('Share')
  assert.equal(hands.held, null)
  assert.match(last(), /^(For me|Sweet|I was hungry)/)
  assert.ok(!world.trust)
})

test('for three minutes they refuse honest fruit too, and the stolen one for good', async () => {
  const {p, hands, world, to, steal, sell, press, last, tick, bunga, wak} = await setup(), o = steal()
  tick(0.1)
  press('Put down')
  tick(0.7)
  assert.equal(hands.held, null)
  const mine = hands.make('mango', 200, 1, 201)
  hands.give(mine)
  for (const [q, line] of [[bunga, MAN], [wak, SHOUT]]) {
    to(q)
    sell()
    assert.equal(last(), line)
    press('Share')
    assert.equal(last(), line)
    assert.equal(hands.held, mine)
  }
  tick(181)
  to(wak)
  sell()
  assert.equal(world.pitis, 12)
  hands.take(o)
  tick(0.7)
  assert.equal(hands.held, o)
  to(wak)
  sell()
  assert.equal(last(), GOODS)
  to(bunga)
  sell()
  assert.equal(last(), OWN)
  assert.equal(hands.held, o)
})

test('the mark is saved with the fruit, and an old save loads without one', async () => {
  const a = await setup()
  a.steal()
  assert.ok(keeper({hero:a.p, world:a.world}).save())
  const s = saved(), b = await setup()
  assert.deepEqual(s.held.heard.sort(), ['bunga', 'edge', 'kassim', 'wak'])
  keeper({hero:b.p, world:b.world, off:true}).restore(saved())
  for (const [q, line] of [[b.bunga, OWN], [b.wak, GOODS]]) {
    b.to(q)
    b.sell()
    assert.equal(b.last(), line)
  }
  delete s.held.heard
  const c = await setup()
  keeper({hero:c.p, world:c.world, off:true}).restore(s)
  c.to(c.wak)
  c.sell()
  assert.equal(c.hands.held, null)
})

test('fruit taken with no seller there carries no mark, and every refusal has Malay', async () => {
  const {hands, folk, to, press, tick, p, wak, world} = await setup()
  folk.list.length = 0
  const o = hands.make('mango', 200, 0.3, 200.4, {price:1, seller:'bunga'})
  tick()
  p.offer.go()
  tick(0.7)
  assert.equal(hands.held, o)
  to(wak)
  press('Share')
  assert.equal(hands.held, null)
  assert.equal(world.trust, 0.4)
  for (const line of [OWN, BACK, MAN, GOODS, SHOUT]) assert.ok(MS[line])
})

test('the robbed seller takes her own fruit back, without thanks, and stays angry', async () => {
  const {hands, world, to, steal, sell, press, last, bunga} = await setup()
  steal()
  to(bunga)
  press('Share')
  assert.equal(last(), BACK)
  assert.equal(hands.held, null)
  assert.equal(world.pitis, 10)
  assert.ok(!world.trust)
  hands.give(hands.make('mango', 200, 1, 201))
  to(bunga)
  sell()
  assert.equal(last(), MAN)
})

test('only the one who held the keris is blamed, but the fruit stays stolen', async () => {
  const {p, hands, world, to, steal, sell, last, tick, bunga, wak} = await setup()
  world.holder = 'wan'
  const o = steal()
  world.holder = null
  to(wak)
  sell()
  assert.equal(last(), GOODS)
  assert.equal(hands.held, o)
  for (const q of [bunga, wak]) {
    hands.lose()
    hands.give(hands.make('mango', 200, 1, 201))
    to(q)
    sell()
    assert.equal(hands.held, null, q.who)
  }
  const mine = hands.make('mango', 200, 1, 201)
  hands.give(mine)
  world.holder = 'wan'
  for (const [q, line] of [[bunga, MAN], [wak, SHOUT]]) {
    to(q)
    sell()
    assert.equal(last(), line)
    assert.equal(hands.held, mine)
  }
})

test('every robbed seller refuses to sell for three minutes, in a town or not', async () => {
  const {p, hands, world, to, steal, tick, bunga, folk} = await setup()
  bunga.town = false
  steal()
  hands.lose()
  const buy = () => {
    Object.assign(p, {x:200, z:201, feet:0, heading:Math.PI, turned:Math.PI, yaw:0})
    tick()
    assert.match(p.offer.label, /^Buy/)
    p.offer.go()
    tick(0.7)
  }
  hands.make('mango', 200, 0.3, 200.4, {price:1, seller:'bunga'})
  buy()
  assert.ok(['Not to you. I remember your face.', 'You took from me. Go and buy somewhere else.'].includes(folk.said.at(-1)))
  assert.equal(hands.held, null)
  tick(181)
  buy()
  assert.equal(hands.held?.kind, 'mango')
  assert.equal(world.pitis, 9)
})
