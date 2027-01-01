import test from 'node:test'
import assert from 'node:assert/strict'
import {field, seed} from './field.mjs'
const {loadFight} = await import('../../jetty/src/fight.js')
const {learnt} = await import('../../jetty/src/lesson.js')
const {hour} = await import('../../jetty/src/hours.js')
const {taste} = await import('../../jetty/src/taste.js')
const law = {guards:[], level:0, hunted:false, nav:() => ({stand:(x, z, y) => y, straight:() => true})}

async function ring(n = 1) {
  seed(n)
  hour('evening')
  localStorage.clear()
  const f = await field(loadFight, {x:-24.3, z:-54, also:[law]})
  await f.loaded(() => f.part.fight.ready)
  f.tick()
  return {...f, fight:f.part.fight}
}
const menu = () => [...document.querySelectorAll('#moves')].at(-1)
const rows = () => [...menu().querySelectorAll('button')]
const named = name => rows().find(b => b.firstElementChild.textContent === name)
async function spar(n, move = 'Arm throw', known) {
  const f = await ring(n)
  if (known) f.fight.moves = known
  assert.equal(f.p.offer?.label, 'Spar')
  f.p.offer.go()
  named(move).click()
  f.tick()
  return {...f, him:f.fight.teacher.f}
}
const swing = (him, p) => {
  Object.assign(him, {st:'wind', t:0, done:false, cd:9})
  Object.assign(him.b, {x:p.x + Math.sin(p.heading), z:p.z + Math.cos(p.heading), y:p.feet, yaw:p.heading + Math.PI})
}

test('punches, elbows and kicks chain, land and cost stamina', async () => {
  const {fight, him, tick, p} = await spar()
  him.wary = 0
  const used = new Set(), full = him.hp
  tick(3, () => {
    him.st = 'near'
    him.cd = 9
    fight.strike()
    used.add(fight.state.act)
    return used.size > 3
  })
  for (const name of ['punch', 'elbow', 'kick']) assert.ok(used.has(name), name)
  assert.ok(him.hp < full)
  assert.ok(p.energy < 1)
})

test('after he is hit an enemy still shows his guard and the blow that is coming', async () => {
  const {fight, him, tick} = await spar()
  Object.assign(him, {wary:0, cd:99})
  assert.ok(tick(3, () => { fight.strike(); return him.hp < him.full }))
  tick(1.5)
  const guard = [...him.pose.R]
  Object.assign(him, {st:'wind', t:0, done:true, cd:99})
  tick(0.36)
  assert.ok(Math.hypot(...him.pose.R.map((v, i) => v - guard[i])) > 0.15, 'his fist goes back before the punch')
})

test('beating Pak Damar ends the bout and teaches the first skill', async () => {
  for (const n of [1, 2, 3]) {
    const {fight, him, tick, p} = await spar(n)
    const won = tick(60, () => {
      p.health = 1
      p.energy = 1
      p.spent = false
      fight.strike()
      return fight.skill > 0
    })
    assert.ok(won, 'seed ' + n)
    assert.ok(him.down && him.out)
    assert.equal(localStorage.getItem('keris-silat'), '1 throw')
    tick(8)
    assert.equal(p.mode, null)
    assert.equal(fight.foes.length, 0)
    assert.equal(fight.teacher.f, null)
  }
})

test('a hit hurts, a held block saves him and a late block locks the arm', async () => {
  const {him, tick, p} = await spar()
  const hit = () => {
    swing(him, p)
    tick(0.6)
  }
  hit()
  assert.ok(p.health < 1, 'an open guard gets hit')
  tick(1)
  p.health = 1
  window.dispatchEvent(new window.KeyboardEvent('keydown', {code:'KeyL'}))
  tick(0.6, () => { him.st = 'near'; him.cd = 9 })
  const before = p.energy
  hit()
  assert.equal(p.health, 1)
  assert.ok(p.energy < before, 'blocking costs stamina')
  window.dispatchEvent(new window.KeyboardEvent('keyup', {code:'KeyL'}))
  tick(0.6, () => { him.st = 'near'; him.cd = 9 })
  swing(him, p)
  tick(0.35)
  p.press('KeyL')
  tick(0.4, () => him.st === 'dizzy')
  p.release('KeyL')
  assert.equal(him.st, 'dizzy')
  assert.ok(him.held)
  assert.equal(p.health, 1)
})

test('a dodge moves him out of the way without harm', async () => {
  const {him, tick, p} = await spar()
  const at = [p.x, p.z]
  swing(him, p)
  tick(0.35)
  p.press('Space')
  tick(0.4)
  p.release('Space')
  assert.equal(p.health, 1)
  assert.ok(Math.hypot(p.x - at[0], p.z - at[1]) > 0.7)
})

test('losing to Pak Damar never kills him', async () => {
  const {him, tick, p, fight} = await spar()
  let sent = 0, low = 1
  p.fallen = () => sent++
  tick(60, () => {
    low = Math.min(low, p.health)
    return !fight.teacher.f
  })
  assert.equal(fight.teacher.f, null)
  assert.ok(low > 0)
  assert.equal(sent, 0)
  assert.ok(p.health >= 0.5)
  assert.equal(fight.skill, 0)
})

test('thugs take five pitis and leave, or fight and drop coins', async () => {
  for (const pays of [true, false]) {
    const {fight, tick, p, world} = await ring(5)
    Object.assign(p, {x:0, z:-40, moved:true})
    world.pitis = 9
    fight.thugs()
    assert.ok(tick(30, () => p.offer?.label === 'Pay 5 pitis'), 'they ask')
    if (pays) p.offer.go()
    else {
      assert.ok(tick(20, () => fight.state.mood === 'fight'), 'they attack when he does not pay')
      assert.equal(fight.foes.length, 2)
      assert.ok(tick(90, () => {
        Object.assign(p, {health:1, energy:1, spent:false})
        fight.strike()
        return fight.state.mood === 'flee'
      }), 'he can win')
    }
    assert.equal(fight.state.mood, 'flee')
    assert.ok(pays ? world.pitis === 4 : world.pitis > 9, String(world.pitis))
    assert.ok(tick(90, () => fight.state.mood === 'away'), 'they go away')
    assert.equal(fight.foes.length, 0)
  }
})

test('by clear day no thugs come', async () => {
  const {fight, tick, p, world} = await ring()
  Object.assign(p, {x:0, z:-40, moved:true})
  world.pitis = 9
  hour('day')
  fight.thugs()
  assert.equal(tick(20, () => fight.state.mood !== 'away'), false)
  hour('evening')
})

async function mugged(n = 5) {
  const g = await ring(n), {fight, tick, p, world} = g
  let sent = 0, seen = {}
  p.fallen = () => sent++
  Object.assign(p, {x:0, z:-40, moved:true})
  world.pitis = 9
  const at = g.part.update
  g.part.update = (...a) => { at(...a); seen = {offer:p.offer, acts:p.acts} }
  fight.thugs()
  assert.ok(tick(60, () => fight.state.mood === 'fight'))
  tick(0.3)
  return {...g, seen:() => seen, sent:() => sent, lose:() => (tick(20, () => { p.health = Math.min(p.health, 0.05); return fight.state.down }), assert.ok(fight.state.down))}
}

test('his first lost fight wakes him in 2026, later ones can be tried again on the spot', async () => {
  const {fight, tick, p, seen, sent, lose, part} = await mugged()
  lose()
  tick(3)
  assert.equal(sent(), 1)
  assert.equal(seen().offer, null)
  part.recall(JSON.parse(JSON.stringify(part.keep())))
  fight.again()
  assert.equal(fight.state.down, false)
  tick(0.2)
  const start = fight.foes.map(f => f.full), [one] = fight.foes
  one.hp = 1
  lose()
  tick(0.6)
  assert.equal(sent(), 1)
  assert.equal(seen().offer.label, 'Try again')
  assert.equal(seen().acts[0].label, 'Give up')
  const card = [...document.querySelectorAll('#close')].at(-1)
  assert.ok(card.classList.contains('on'))
  assert.match(card.textContent, /They had 63% left/, 'one of eight blows is true: ' + card.textContent)
  seen().offer.go()
  assert.equal(p.mode.name, 'fight')
  assert.ok(p.health >= 0.75)
  assert.deepEqual(fight.foes.map(f => f.hp), start)
  tick(0.1)
  assert.ok(!card.classList.contains('on'))
  lose()
  tick(0.6)
  assert.match(card.textContent, /They had 100% left. Your best: 63%/)
  seen().acts[0].go()
  assert.equal(sent(), 2)
})

test('Try again with Pak Damar starts the same bout over', async () => {
  const {him, tick, p, fight, part} = await spar()
  let offer = null
  const at = part.update
  part.update = (...a) => { at(...a); offer = p.offer }
  him.hp = 3
  assert.ok(tick(60, () => { p.health = Math.min(p.health, 0.2); return fight.state.down }))
  tick(0.7)
  assert.equal(offer.label, 'Try again')
  offer.go()
  tick(0.1)
  assert.equal(him.hp, him.full)
  assert.equal(p.mode.name, 'fight')
  assert.equal(fight.teacher.f, him)
})

test('a swing from outside the picture is marked and heard on its side, and still lands', async () => {
  const {him, tick, p} = await spar(), marks = [...document.querySelectorAll('#threat')].at(-1).children
  const from = (x, z) => {
    Object.assign(him, {st:'wind', t:0, done:false, cued:false, cd:9})
    Object.assign(him.b, {x:p.x + x, z:p.z + z, y:p.feet, yaw:Math.atan2(-x, -z)})
    p.heard = []
    p.health = 1
    tick(0.1)
    return [[...marks].map(m => m.classList.contains('on')), p.heard.filter(n => n.cue === 'threat').map(n => Math.sign(n.pan))]
  }
  assert.deepEqual(from(0, -1), [[false, false], []])
  assert.deepEqual(from(-0.6, 4), [[true, false], [-1]])
  assert.deepEqual(from(0.9, 0.9), [[false, false], []])
  assert.deepEqual(from(4, 2.8), [[false, true], [1]])
  Object.assign(him.b, {x:p.x + 0.9, z:p.z})
  tick(0.8)
  assert.ok(p.health < 1)
  assert.ok(![...marks].some(m => m.classList.contains('on')))
})

test('a pale strip shows what a blow cost, waits, then drains to the bar', async () => {
  const {tick, p, him} = await spar(), [pale, bar] = [...document.querySelectorAll('#health')].at(-1).children
  const wide = o => +o.style.transform.match(/[\d.]+/)[0]
  him.cd = 99
  p.health = 1
  tick(0.1)
  p.health = 0.7
  tick(0.3)
  assert.deepEqual([wide(pale), wide(bar)], [1, 0.7])
  p.health = 0.5
  tick(0.4)
  assert.deepEqual([wide(pale), wide(bar)], [1, 0.5])
  tick(0.4)
  assert.ok(wide(pale) < 1 && wide(pale) > 0.5)
  tick(1)
  assert.equal(wide(pale), 0.5)
})

test('once a fight a last blow leaves him barely standing, and a new try gives the chance back', async () => {
  const {fight, tick, p} = await mugged(), [one, two] = fight.foes
  const blow = health => {
    Object.assign(two, {st:'near', cd:99})
    Object.assign(two.b, {x:p.x + 5, z:p.z})
    p.health = health
    swing(one, p)
    tick(0.52)
    return p.health
  }
  assert.ok(blow(0.1) > 0, 'he keeps his feet')
  const left = p.health
  assert.equal(blow(left), left, 'and gets a moment of safety')
  tick(1)
  blow(0.1)
  assert.ok(fight.state.down, 'only once')
  fight.again()
  assert.ok(blow(0.1) > 0)
  tick(1.3)
  blow(0.05)
  fight.again()
  blow(0.05)
  assert.ok(fight.state.down, 'he needs enough health before it')
})

test('a strike pressed as a dodge ends is thrown once, an early one is not', async () => {
  const {fight, him, tick, p} = await spar()
  Object.assign(him, {cd:99, wary:0})
  const after = wait => {
    tick(1)
    p.energy = 1
    p.press('Space')
    tick(wait)
    p.release('Space')
    fight.strike()
    let blows = 0, was
    tick(1, () => { const {act} = fight.state; blows += +(!!act && !was); was = act })
    return blows
  }
  assert.equal(after(0.1), 0)
  assert.equal(after(0.3), 1)
})

test('with camera shake off a hard blow leaves the picture still', async () => {
  const {cam, tick, p, him} = await spar()
  const moves = on => {
    taste.shake = on
    swing(him, p)
    let far = 0
    tick(0.6, () => { far = Math.max(far, Math.abs(cam.position.x - p.x)) })
    return far
  }
  const still = moves(0)
  assert.ok(moves(1) > still + 0.005)
  delete taste.shake
})

const parry = (him, p, tick) => {
  Object.assign(him, {st:'near', t:0, cd:99, wary:0, hp:him.full})
  tick(0.6)
  swing(him, p)
  tick(0.35)
  p.press('KeyL')
  tick(0.3, () => him.st === 'dizzy')
  p.release('KeyL')
  tick(0.1)
}

test('three clean blocks let him call the ancestor for ten seconds of room', async () => {
  const {fight, tick, p, seen, lose, part, cam} = await mugged(), [one, two] = fight.foes
  const call = () => seen().acts.find(a => a.label === 'Call the ancestor')
  Object.assign(two, {on:false, cd:1e9})
  for (const n of [1, 2, 3]) {
    assert.equal(call(), undefined)
    parry(one, p, tick)
    assert.equal(fight.state.clean, n)
  }
  Object.assign(one, {st:'wind', t:0.1, done:false})
  p.health = 0.9
  call().go()
  assert.equal(fight.state.clean, 0)
  tick(4)
  assert.ok(Math.hypot(one.b.x - p.x, one.b.z - p.z) > 3.4, 'they back off')
  assert.equal(p.mode.name, 'fight')
  const box = [...document.querySelectorAll('#spirit')].at(-1), left = fight.state.power
  assert.match(box.textContent, /Ancestor · 6/)
  for (let i = 0; i < 60; i++) part.update(p, cam, 0)
  assert.equal(fight.state.power, left, 'a pause holds it')
  assert.ok(!box.classList.contains('ending'))
  tick(4.2)
  assert.ok(box.classList.contains('ending'))
  assert.equal(p.health, 0.9)
  one.cd = 0
  tick(2)
  assert.equal(fight.state.power, 0)
  assert.ok(tick(6, () => one.st === 'wind'), 'then they come back')
  for (let i = 0; i < 3; i++) parry(one, p, tick)
  call().go()
  p.health = 0.01
  tick(10.2)
  swing(one, p)
  lose()
  tick(0.1)
  assert.deepEqual([fight.state.clean, fight.state.power], [0, 0])
})

test('blocks in a lesson or on a boarded ship do not wake the ancestor', async () => {
  const {fight, him, tick, p} = await spar()
  for (let i = 0; i < 3; i++) parry(him, p, tick)
  assert.equal(him.st, 'dizzy')
  assert.equal(fight.state.clean, 0)
})

test('each weapon has its own answer, told once', async () => {
  const {fight, tick, p, part} = await mugged(), [one, two] = fight.foes, told = []
  p.tell = line => told.push(line)
  two.on = false
  two.cd = 1e9
  const face = (weapon, far = 1.6) => {
    Object.assign(one, {weapon, st:'near', cd:99, wary:0, hp:one.full, more:weapon === 'fist'})
    Object.assign(p, {health:1, energy:1, spent:false})
    tick(1.2, () => { one.st = 'near'; one.cd = 99 })
    Object.assign(one, {st:'wind', t:0, done:false, more:weapon === 'fist'})
    Object.assign(one.b, {x:p.x + Math.sin(p.heading) * far, z:p.z + Math.cos(p.heading) * far, y:p.feet, yaw:p.heading + Math.PI})
  }
  Object.assign(one, {weapon:'spear', cd:99})
  tick(5)
  face('spear')
  tick(0.31)
  const side = p.heading + Math.PI / 2
  p.x += Math.sin(side)
  p.z += Math.cos(side)
  tick(0.4)
  assert.equal(p.health, 1, 'a spear misses a step to the side')
  face('spear')
  tick(0.7)
  assert.ok(p.health < 1, 'and finds him if he stands still')

  face('fist', 1)
  tick(1.5)
  assert.ok(p.health < 0.8, 'both fists land')
  face('fist', 1)
  tick(0.35)
  p.press('KeyL')
  tick(0.3)
  p.release('KeyL')
  assert.equal(one.st, 'dizzy')
  tick(0.8)
  assert.equal(p.health, 1, 'a timed block stops the second')

  face('parang', 4)
  one.b.x += 3
  tick(1.1)
  assert.equal(one.st, 'open')
  assert.ok([...document.querySelectorAll('#pips')].at(-1).classList.contains('open'))
  Object.assign(one.b, {x:p.x + Math.sin(p.heading), z:p.z + Math.cos(p.heading)})
  one.wary = 1
  const full = one.hp
  fight.strike()
  tick(0.25)
  assert.ok(one.hp <= full - 2, 'he cannot ward while he recovers')
  face('parang')
  tick(1.1)
  assert.notEqual(one.st, 'open')
  assert.deepEqual(told.map(line => line.match(/spear|parang/)[0]), ['spear', 'parang'])
  assert.deepEqual(Object.keys(part.keep().fight.met).sort(), ['fist', 'parang', 'spear'])
})

test('a warded strike rocks him back and the answer cannot be hammered down', async () => {
  const {fight, him, tick, p} = await spar(), full = him.hp
  Object.assign(him, {wary:1, cd:99})
  Object.assign(him.b, {x:p.x + Math.sin(p.heading), z:p.z + Math.cos(p.heading)})
  tick(3, () => { fight.strike(); return p.health < 1 })
  assert.equal(him.hp, full)
  assert.ok(p.health < 1)
})

test('Pak Damar offers three moves he has not taught, and every one can be had in the end', async () => {
  const {fight, p, world, tick, him} = await spar(1, 'Leg sweep')
  him.hp = 1
  him.wary = 0
  assert.ok(tick(20, () => { fight.strike(); return fight.skill }))
  assert.deepEqual(fight.moves, ['sweep'])
  for (const n of [2, 3, 4, 5]) {
    assert.ok(tick(20, () => !p.mode && !fight.teacher.f && p.offer?.label === 'Spar'))
    p.offer.go()
    assert.equal(world.halt, true)
    assert.equal(rows().length, Math.min(3, 6 - n) + 1)
    assert.ok(rows().slice(0, -1).every(b => b.querySelector('em').textContent.length > 20))
    named('Not now').click()
    assert.ok(!world.halt && menu().hidden && !fight.teacher.f)
    p.offer.go()
    window.dispatchEvent(new window.KeyboardEvent('keydown', {code:'Escape'}))
    assert.ok(!world.halt && menu().hidden && !fight.teacher.f)
    p.offer.go()
    window.dispatchEvent(new window.KeyboardEvent('keydown', {code:'Enter'}))
    const f = fight.teacher.f
    Object.assign(f, {hp:1, wary:0})
    assert.ok(tick(20, () => { Object.assign(p, {health:1, energy:1, spent:false}); fight.strike(); return fight.skill === n }))
  }
  assert.equal(new Set(fight.moves).size, 5)
  assert.ok(tick(20, () => !p.mode && !fight.teacher.f && p.offer?.label === 'Spar'))
  p.offer.go()
  assert.ok(fight.teacher.f && !world.halt, 'then he only spars')
})

test('a lost lesson teaches nothing and an old save keeps its moves', async () => {
  const {fight, tick, p} = await spar(1, 'Counter')
  assert.ok(tick(60, () => { p.health = Math.min(p.health, 0.2); return !fight.teacher.f }))
  assert.deepEqual([...fight.moves], [])
  for (const [old, moves] of [[null, []], ['1', ['throw']], ['2', ['throw', 'sweep']], ['3', ['throw', 'sweep']], ['2 stop,disarm', ['stop', 'disarm']]]) assert.deepEqual(learnt(old).moves, moves)
  assert.equal(learnt('3').skill, 3)
})

test('a counter after a slipped blow cannot be blocked, and only comes after one', async () => {
  for (const n of [1, 2, 3, 4]) {
    const {fight, him, tick, p} = await spar(n, 'Counter'), full = him.hp
    him.wary = 1
    swing(him, p)
    tick(0.35)
    p.press('Space')
    tick(0.3)
    p.release('Space')
    fight.strike()
    assert.ok(tick(0.6, () => fight.state.act === 'counter'), 'seed ' + n)
    tick(0.3)
    assert.ok(him.hp < full - 1)
    him.st = 'near'
    him.cd = 99
    tick(1)
    fight.strike()
    assert.notEqual(fight.state.act, 'counter')
  }
})

test('one early strike stops his swing, a late or hammered one does not', async () => {
  for (const n of [1, 2, 3, 4]) {
    const {fight, him, tick, p} = await spar(n, 'Stop kick', ['throw'])
    const answer = (at, before) => {
      Object.assign(him, {st:'near', cd:99, wary:0, hp:him.full, steady:0})
      tick(1.5, () => { him.st = 'near' })
      Object.assign(p, {health:1, energy:1, spent:false})
      if (before) fight.strike(), tick(0.3)
      swing(him, p)
      tick(at)
      fight.strike()
      const {act} = fight.state
      tick(0.6)
      return [act, p.health === 1]
    }
    assert.deepEqual(answer(0.2), ['stop', true], 'seed ' + n)
    assert.deepEqual(answer(0.42), ['stop', false])
    assert.notEqual(answer(0.1, true)[0], 'stop')
  }
})

test('a timed block takes his weapon until the fight is over, with or without the keris', async () => {
  for (const keris of [false, true]) {
    const {fight, tick, p} = await mugged(), [one, two] = fight.foes
    fight.moves = ['throw', 'disarm']
    Object.assign(two, {on:false, cd:1e9})
    one.weapon = 'spear'
    if (keris) fight.swap()
    parry(one, p, tick)
    fight.strike()
    assert.equal(fight.state.act, 'disarm')
    tick(0.3)
    assert.deepEqual([one.weapon, one.bare], ['fist', 'spear'])
    Object.assign(one, {hp:3, st:'near', cd:0})
    assert.ok(tick(20, () => { p.health = Math.min(p.health, 0.05); return fight.state.down }))
    fight.again()
    assert.deepEqual([one.weapon, one.bare], ['spear', null])
  }
})

test('a man thrown into his friends breaks their swings', async () => {
  const {fight, tick, p} = await mugged(), [one, two] = fight.foes
  fight.moves = ['throw']
  Object.assign(two, {on:false, cd:1e9})
  parry(one, p, tick)
  fight.strike()
  assert.equal(fight.state.act, 'throw')
  Object.assign(two, {on:true, st:'wind', t:-9})
  Object.assign(two.b, {x:one.b.x + 1, z:one.b.z})
  assert.ok(tick(0.6, () => two.st === 'hurt'))
  assert.ok(one.down)
})

test('the fight offers the same strike as the big touch button, so only one shows', async () => {
  const {p, tick} = await spar(3)
  tick(0.5)
  assert.equal(p.acts.find(a => a.key === 'J').go, p.strike)
})

test('Pak Damar walks home and still offers a lesson after a spar that drifted', async () => {
  const {p, fight, tick} = await ring(4), {b} = fight.teacher, home = [b.x, b.z]
  Object.assign(b, {x:b.x - 7, z:b.z + 4})
  Object.assign(p, {x:b.x + 1, z:b.z})
  tick(0.1)
  assert.equal(p.offer?.label, 'Spar')
  tick(12)
  assert.ok(Math.hypot(b.x - home[0], b.z - home[1]) < 0.3)
})

const downed = async (strong, n = 1) => {
  const f = await spar(n), friendly = false, {him, p, fight, tick} = f
  Object.assign(him, {friendly, kind:'thug', might:strong, down:true, out:false, st:'fall', t:.6, rest:5, hp:4, trod:0, cd:9})
  Object.assign(him.b, {x:p.x, z:p.z, y:p.feet, yaw:0})
  p.x = him.b.x
  p.z = him.b.z + .8
  p.health = 1
  return f
}

test('a man on the ground can be stomped, and gets up hurt', async () => {
  const {fight, him, tick, p} = await downed(-99)
  seed(987654321)
  fight.strike()
  tick(.1)
  assert.equal(fight.state.act, 'stomp')
  tick(.8)
  assert.ok(him.hp < 4 && him.hp > 2)
  assert.equal(him.down, true)
  assert.equal(p.health, 1)
})

test('he can catch the leg: it hurts, the player goes down, and he is up first', async () => {
  let f
  for (let n = 1; n < 9 && !/reap|rise/.test(f?.him.st); n++) {
    f = await downed(99, n)
    f.fight.strike()
    f.tick(.5)
  }
  const {fight, him, tick, p} = f
  assert.ok(p.health < 1)
  assert.equal(him.hp, 4)
  assert.match(him.st, /reap|rise/)
  const was = fight.state.act
  fight.strike()
  tick(.1)
  assert.equal(fight.state.act, was, 'he cannot hit while he is on his back')
})

test('the risk grows with the other man’s strength and with each stomp', async () => {
  const {risk} = await import('../../jetty/src/blows.js')
  const {p} = await spar(), s = {h:p}, at = (might, trod = 0, out = false) => risk(s, {might, trod, out})
  assert.ok(at(20) < at(32) && at(32) < at(50))
  assert.ok(at(32) < at(32, 2))
  assert.ok(at(32, 0, true) < at(32))
})

test('the lock holds the camera on the man and lets go on the second press', async () => {
  const {fight, him, tick, p} = await spar()
  assert.equal(p.lock(), true)
  assert.ok(fight.state.locked)
  p.yaw += 2
  him.cd = 99
  tick(1.5)
  const to = Math.atan2(him.b.x - p.x, him.b.z - p.z) + Math.PI, off = Math.abs(Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)))
  assert.ok(off < .5, String(off))
  p.lock()
  assert.equal(fight.state.locked, null)
})
