import test from 'node:test'
import assert from 'node:assert/strict'
import {chase, sea} from './afloat.mjs'
const {hit, raider} = await import('../../jetty/src/raiders.js')
const {worth} = await import('../../jetty/src/battle.js')

const kapalAt = g => g.kapal.b
test('two robber boats are found, fought off with the guns and leave cargo behind', async () => {
  const g = await sea(3), {battle, kapal, dock, tick, folk, p} = g
  dock.hold.goods.rice = 2
  assert.ok(battle.spawn(['perahu', 'perahu'], -60, 250))
  assert.match(folk.said.at(-1), /Robbers! 2 boats/)
  tick(0.2)
  assert.equal(battle.mood, 'hunted')
  const go = chase(g)
  assert.ok(tick(200, () => (go(), battle.wins > 0)), 'won, hull ' + kapal.health + ' ' + battle.pack.map(o => o.st + o.hp))
  assert.ok(kapal.health > 0.2)
  assert.ok(battle.floats.length > 0)
  assert.ok(p.tried.fired > 1)
})

test('a robber lancaran gives up, is boarded, and her crew is beaten on her own deck', async () => {
  const g = await sea(2), {battle, kapal, fight, tick, p, world} = g
  battle.spawn(['aru'], -60, 250, 60)
  const o = battle.pack[0]
  tick(0.5)
  while (o.st !== 'beaten') hit(o)
  Object.assign(o.b, {x:kapal.b.x + 12, z:kapal.b.z + 14, speed:0})
  tick(0.1)
  battle.board.start(o)
  assert.ok(tick(9, () => battle.board.on === 'fight') || (await new Promise(f => setTimeout(f, 900)), tick(1, () => battle.board.on === 'fight')))
  assert.ok(kapal.aboard())
  assert.equal(fight.foes.length, 3)
  const [her] = [o.b]
  Object.assign(p, {x:her.x, z:her.z})
  p.feet = p.floor(p.x, p.z, 2)
  const money = world.pitis
  assert.ok(tick(90, () => {
    p.health = p.energy = 1
    p.spent = false
    fight.strike()
    return battle.board.on === 'won'
  }), 'her crew is beaten: ' + JSON.stringify(fight.state))
  let offer = null
  const at = g.part.update
  g.part.update = (...a) => { at(...a); offer = p.offer }
  assert.ok(tick(12, () => offer?.label === 'Take her cargo'))
  offer.go()
  tick(1)
  assert.equal(p.mode.name, 'helm')
  assert.ok(world.pitis > money + 40)
  assert.equal(fight.foes.length, 0)
  assert.equal(o.st, 'sink')
})

test('from the small ship he fires, comes alongside either way round and stands on both decks', async () => {
  for (const turned of [0, Math.PI]) {
    const g = await sea(2), {battle, kapal, tick, p} = g
    kapal.swap('penjajap')
    tick(0.1)
    battle.fire()
    battle.spawn(['aru'], -60, 250, 60)
    const o = battle.pack[0]
    tick(0.5)
    while (o.st !== 'beaten') hit(o)
    Object.assign(o.b, {x:kapal.b.x + 12, z:kapal.b.z + 6, hd:kapal.b.hd + turned, speed:0})
    tick(0.1)
    battle.board.start(o)
    tick(9)
    await new Promise(f => setTimeout(f, 900))
    tick(1)
    assert.equal(battle.board.on, 'fight')
    assert.ok(kapal.aboard())
    assert.ok(g.fight.foes.length === 3)
  }
})

test('beaten on her deck, he can try again from his own ship with all three back up', async () => {
  const g = await sea(2), {battle, kapal, fight, tick, p, part} = g
  part.recall({fight:{woken:true, best:{}}})
  battle.spawn(['aru'], -60, 250, 60)
  const o = battle.pack[0]
  tick(0.5)
  while (o.st !== 'beaten') hit(o)
  Object.assign(o.b, {x:kapal.b.x + 12, z:kapal.b.z + 14, speed:0})
  tick(0.1)
  battle.board.start(o)
  tick(9)
  await new Promise(f => setTimeout(f, 900))
  tick(1)
  assert.equal(battle.board.on, 'fight')
  Object.assign(p, {x:o.b.x, z:o.b.z})
  p.feet = p.floor(p.x, p.z, 2)
  Object.assign(fight.foes[0], {hp:0, down:true, out:true, st:'fall', t:1})
  assert.ok(tick(60, () => { p.health = Math.min(p.health, 0.05); return fight.state.down }))
  tick(0.6)
  fight.again()
  tick(0.2)
  assert.ok(kapal.aboard())
  assert.equal(battle.board.on, 'fight')
  assert.ok(fight.foes.length === 3 && fight.foes.every(f => f.hp === f.full && !f.down))
})

test('losing costs cargo and coins, never his life, and the robbers go', async () => {
  const g = await sea(5), {battle, kapal, dock, world, tick, p} = g
  dock.hold.goods.clove = 8
  world.pitis = 100
  battle.spawn(['perahu', 'perahu', 'perahu'], -60, 250)
  tick(0.2)
  Object.assign(battle.pot, {n:3, sum:34, boats:3})
  kapal.health = 0.01
  kapal.hurt(0.5)
  assert.ok(kapal.health > 0.1)
  assert.equal(world.pitis, 65)
  assert.equal(battle.pot.sum, 0)
  assert.equal(dock.hold.goods.clove, 3)
  assert.equal(p.mode.name, 'helm')
  assert.ok(battle.pack.every(o => o.st === 'flee'))
  assert.ok(tick(60, () => battle.mood === 'calm'))
})

test('a boat beside a slow ship steals cargo, and sinking it gives the cargo back', async () => {
  const g = await sea(4), {battle, kapal, dock, tick, b} = g
  dock.hold.goods.china = 4
  battle.spawn(['perahu'], -60, 250)
  const o = battle.pack[0]
  tick(0.1)
  Object.assign(b, {speed:0, up:false, sail:0})
  Object.assign(o, {loot:5.1})
  tick(0.05)
  assert.deepEqual(o.took, ['china', 3])
  assert.equal(dock.hold.goods.china, 1)
  while (!o.out) hit(o)
  tick(0.1)
  assert.ok(battle.floats.some(f => f.kind === 'china' && f.n === 3))
})

test('a robber hunt taken from the clerk leads to an island and is paid at a jetty', async () => {
  const g = await sea(6), {battle, kapal, dock, tick, world, b, p} = g
  const box = [...document.querySelectorAll('#dock')].at(-1), row = label => [...box.querySelectorAll('nav button')].find(o => o.querySelector('span').textContent === label)
  p.mode = null
  Object.assign(b, {x:-286.2, z:4, speed:0, port:'upeh'})
  dock.open('upeh')
  row('Hunt sea robbers').click()
  dock.close()
  assert.ok(battle.hunt.on)
  const {hunt} = battle, before = world.pitis
  b.port = null
  Object.assign(b, {x:[-560, 150, 610][hunt.isle], z:[262, 214, 200][hunt.isle] + 160})
  kapal.take(p)
  tick(0.2)
  assert.equal(battle.mood, 'hunted')
  assert.equal(battle.pack.length, hunt.pack.length)
  for (const o of battle.pack) while (!o.out) hit(o)
  assert.ok(tick(3, () => battle.hunt.done))
  g.part.recall(JSON.parse(JSON.stringify(g.part.keep())))
  p.mode = null
  Object.assign(b, {x:413.8, z:-16.5, speed:0, port:'hilir'})
  dock.open('hilir')
  row('Collect the reward').click()
  assert.equal(world.pitis, before + hunt.pay)
  assert.equal(battle.hunt, null)
  dock.close()
})

test('the reward grows with every boat on one voyage, waits at sea and is paid at a jetty', async () => {
  const g = await sea(7), {battle, kapal, tick, world, b, part} = g
  for (let i = 1; i < 12; i++) assert.ok(worth(i) > worth(i - 1))
  const before = world.pitis
  let sum = 0
  for (let i = 0; i < 3; i++) {
    battle.spawn(['perahu'], b.x, b.z)
    while (!battle.pack[0].out) battle.pack[0].hp = 1, battle.pack[0].struck({own:battle.me})
    sum += worth(i)
    assert.equal(battle.pot.sum, sum)
    battle.floats.length = 0
    tick(2.6)
  }
  assert.equal(world.pitis, before, 'nothing is paid at sea')
  part.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.equal(battle.pot.sum, sum)
  Object.assign(b, {x:-286.2, z:4, speed:0, port:'upeh'})
  tick(0.1)
  assert.equal(world.pitis, before + sum)
  assert.equal(battle.pot.sum, 0)
})

test('rare finds come at least every fifteen chests, each only once, and stay his', async () => {
  const g = await sea(8), {battle, dock, tick, part, p} = g
  const own = new Set(), shop = {own:new Set(), give(k, id) { this.own.add(k + ':' + id); return 'x' }}
  p.parts.push({shop})
  let since = 0, all = 0, got = []
  while (got.length < 7 && all++ < 400) {
    since++
    const r = battle.lucky(false)
    if (!r) { assert.ok(since < 15); continue }
    since = 0
    got.push(r.join(':'))
    r[0] === 'hilt' || r[0] === 'sheath' ? shop.give(...r) : dock.give(...r)
  }
  assert.equal(new Set(got).size, 7, got.join(' '))
  assert.ok(all / 7 > 5, 'rare stays rare: one in ' + all / 7)
  let last = null
  for (let i = 0; i < 20 && !last; i++) last = battle.lucky(false)
  assert.equal(last[0], 'coins')
  p.mode = null
  Object.assign(kapalAt(g), {x:-286.2, z:4, speed:0, port:'upeh'})
  dock.open('upeh', 'yard')
  const box = [...document.querySelectorAll('#dock')].at(-1), row = label => [...box.querySelectorAll('nav button')].find(o => o.querySelector('span').textContent === label)
  row('Sails').click()
  assert.ok(row('Indigo and gold') && row('Sunset') && row('Red bands'))
  dock.close()
})

test('a chest pays coins after a short wait', async () => {
  const g = await sea(9), {battle, tick, world, b} = g, before = world.pitis
  battle.floating('coins', b.x, b.z, 9)
  assert.ok(tick(4, () => battle.floats.length === 0))
  assert.equal(world.pitis, before)
  tick(1.5)
  assert.equal(world.pitis, before + 9)
})

test('a chest still being opened is saved, and pays its coins or its rare find exactly once', async () => {
  for (const rare of [false, true]) {
    const g = await sea(9), {battle, tick, world, b, part, dock} = g
    if (rare) part.recall({battle:{dry:99}})
    battle.floating('coins', b.x, b.z, 9)
    assert.ok(tick(4, () => battle.floats.length === 0))
    const save = JSON.parse(JSON.stringify(part.keep()))
    tick(1.5)
    const again = await sea(9)
    again.part.recall(save)
    again.tick(1.5)
    assert.equal(again.world.pitis, world.pitis)
    assert.deepEqual([...again.dock.own], [...dock.own])
    assert.equal(again.battle.pot.n, battle.pot.n)
    const late = JSON.parse(JSON.stringify(again.part.keep())), paid = again.world.pitis, third = await sea(9)
    third.part.recall(late)
    third.world.pitis = paid
    third.tick(3)
    assert.equal(third.world.pitis, paid, 'never twice')
    if (!rare) assert.equal(paid, 19)
  }
  const old = await sea(9), {battle:kept} = old.part.keep()
  delete kept.chest
  old.part.recall({battle:kept})
  old.tick(3)
  assert.equal(old.world.pitis, 10)
})

const row = label => [...[...document.querySelectorAll('#dock')].at(-1).querySelectorAll('nav button')].find(o => o.querySelector('span').textContent === label)
const isles = [[-560, 262], [150, 214], [610, 200]]
const lose = async g => {
  const {battle, kapal, dock, tick, b, p} = g
  p.mode = null
  Object.assign(b, {x:-286.2, z:4, speed:0, port:'upeh'})
  dock.open('upeh')
  row('Hunt sea robbers').click()
  dock.close()
  b.port = null
  const [x, z] = isles[battle.hunt.isle]
  Object.assign(b, {x, z:z + 160})
  kapal.take(p)
  tick(0.2)
  assert.equal(battle.mood, 'hunted')
  kapal.hurt(5)
  assert.ok(tick(60, () => battle.mood === 'calm'))
}

test('a lost hunt takes its mark off the dial, survives a save, and can be tried again or given up', async () => {
  const g = await sea(6), {battle, kapal, dock, tick, b, p, part} = g
  await lose(g)
  assert.ok(!kapal.marks().some(m => m.goal), 'no mark for a lost hunt')
  part.recall(JSON.parse(JSON.stringify(part.keep())))
  assert.ok(battle.hunt && !battle.hunt.on)
  p.mode = null
  Object.assign(b, {x:-286.2, z:4, speed:0, port:'upeh'})
  dock.open('upeh')
  assert.ok(!row('Hunt sea robbers') && row('Give up the hunt'))
  row('Try the hunt again').click()
  assert.ok(battle.hunt.on && kapal.marks().some(m => m.goal))
  dock.close()
  battle.hunt.on = false
  dock.open('upeh')
  row('Give up the hunt').click()
  assert.equal(battle.hunt, null)
  dock.close()
  const cycle = {time:23}
  p.parts.push({cycle})
  tick(0.1)
  cycle.time = 1
  tick(0.1)
  p.mode = p.action = null
  dock.open('upeh')
  assert.ok(row('Hunt sea robbers'), 'new work the next morning')
  dock.close()
})

test('cargo from the water stops at a full hold and the rest stays afloat', async () => {
  const {battle, dock, tick, b} = await sea(9)
  dock.hold.goods.rice = 11
  battle.floating('clove', b.x, b.z, 3)
  assert.ok(tick(4, () => dock.hold.goods.clove))
  assert.equal(dock.hold.goods.clove, 1)
  assert.equal(battle.floats[0].n, 2)
  delete dock.hold.goods.rice
  Object.assign(battle.floats[0].b, {x:b.x, z:b.z})
  assert.ok(tick(1, () => !battle.floats.length))
  assert.equal(dock.hold.goods.clove, 3)
})

test('the carpenter mends on a quiet voyage with the helm in hand, and stops for a fight', async () => {
  const {battle, kapal, dock, tick, p} = await sea(3)
  dock.hands.carpenter = true
  kapal.health = 0.5
  tick(5)
  assert.equal(p.mode.name, 'helm')
  assert.ok(kapal.health > 0.515, 'mended to ' + kapal.health)
  battle.spawn(['perahu'], -60, 250)
  tick(0.1)
  const {health} = kapal
  tick(1)
  assert.equal(kapal.health, health)
})

const facing = (g, o, a, d) => {
  const {b, battle, p} = g, w = b.hd + Math.PI + a
  Object.assign(o.b, {x:b.x + Math.sin(w) * d, z:b.z + Math.cos(w) * d, speed:0})
  p.yaw = b.hd + a
  p.looked = 0
  g.tick(1 / 60)
  battle.fire()
}

test('one hit from the bow gun turns a small boat away without a shot, whatever the start', async () => {
  for (const start of [2, 3, 5]) {
    const g = await sea(start), {battle, tick} = g
    battle.spawn(['perahu'], -60, 250)
    const [o] = battle.pack
    tick(0.1)
    Object.assign(o, {hp:9, full:9, st:'aim'})
    facing(g, o, 0, 50)
    assert.equal(battle.sight.s, 0)
    assert.ok(tick(2, () => o.hp < 9), 'the ball hits')
    assert.equal(o.st, 'shy')
    let shots = 0, near = o.d
    tick(9, () => { near = Math.min(near, o.d); shots += battle.guns.live.some(l => l.own === o); return o.st !== 'shy' })
    assert.equal(o.st, 'shy')
    assert.equal(shots, 0)
    assert.ok(o.d > near + 8, `start ${start}: ${o.d} m away after ${near} m`)
    assert.ok(tick(6, () => o.st !== 'shy'), 'and then it tries again')
  }
})

test('broadsides open the lancaran for boarding much sooner than the bow gun', async () => {
  const g = await sea(3), {battle, tick} = g, shots = {}
  for (const [name, bow] of [['side', false], ['bow', true]]) {
    battle.spawn(['aru'], g.b.x, g.b.z)
    const [o] = battle.pack
    let n = 0
    while (o.st !== 'beaten' && n++ < 60) o.struck({own:battle.me, bow})
    assert.equal(o.st, 'beaten')
    shots[name] = n
  }
  assert.ok(shots.bow >= shots.side * 2.5 && shots.side <= 10, JSON.stringify(shots))
  battle.spawn(['aru'], g.b.x, g.b.z)
  const [o] = battle.pack
  tick(0.1)
  facing(g, o, Math.PI / 2, 60)
  assert.equal(battle.sight.s, 1)
  assert.ok(tick(3, () => o.hp <= o.full - 1.5))
})

test('the first small boat and the first lancaran each bring one written cue, once, even after a save', async () => {
  const g = await sea(3), {battle, tick, p, part, b} = g, said = []
  p.tell = t => said.push(t)
  const meet = kinds => { battle.spawn(kinds, b.x, b.z); tick(4); return said.filter(t => /bow gun|side guns/.test(t)).length }
  assert.equal(meet(['perahu']), 1)
  assert.equal(meet(['perahu', 'perahu']), 1)
  assert.equal(meet(['aru', 'perahu']), 2)
  assert.deepEqual(part.keep().battle.met, {perahu:true, aru:true})
})

test('no plain line is marked as already translated', async () => {
  const {readFileSync, readdirSync} = await import('node:fs'), at = new URL('../../jetty/src/', import.meta.url)
  for (const f of readdirSync(at)) assert.doesNotMatch(readFileSync(new URL(f, at), 'utf8'), /tell\?\.\("[^"]*", [\d.]+, true\)/, f)
})
