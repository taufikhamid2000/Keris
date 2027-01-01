import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {field} from './field.mjs'
const {AT, loadAlang, strayed} = await import('../../jetty/src/alang.js')
const {COURSES, loadRace} = await import('../../jetty/src/race.js')
const {HOMES, loadRide} = await import('../../jetty/src/ride.js')
const {loadWanted, trouble} = await import('../../jetty/src/wanted.js')
const {ground} = await import('../../jetty/src/land.js')
const {loadToday, TASKS} = await import('../../jetty/src/today.js')
const {keeper, saved} = await import('../../jetty/src/save.js')
const {MS} = await import('../../jetty/src/words.js')
const {gates} = COURSES.horse, HOME = HOMES.horse
const like = () => ({who:'crew', name:'x', lines:[], x:0, z:0, d:99, m:{group:new THREE.Group()}})

async function yard({time = 12} = {}) {
  const cycle = {time, set(t) { this.time = t }}, dock = {day:1, hold:{freight:[]}, fleet:{list:[]}}, law = {nav:{}, level:0, hunted:false}, wary = new Set()
  const steed = {x:HOME[0], z:HOME[1], y:ground(...HOME), yaw:0, group:new THREE.Group()}, horse = {name:'horse', steed, come:null}
  const also = [{cycle}, {dock}, law, {hands:{wary:p => wary.has(p.who), held:null}}, {herd:[horse]}]
  let world
  const f = await field(async o => {
    world = o.world
    o.folk.list.push(like())
    const race = loadRace(o), alang = await loadAlang(o), today = await loadToday(o)
    also.push(race, alang, today)
    return {update:(...a) => [alang, race, today].forEach(p => p.update(...a)), alang, race, today}
  }, {x:AT[0], z:AT[1] + 1.2, y:ground(...AT), also})
  const {p, folk, tick, part} = f
  const face = () => Object.assign(p, {mode:null, x:AT[0], z:AT[1] + 1.2, feet:ground(...AT), heading:Math.PI, turned:Math.PI, yaw:0})
  const press = label => {
    tick()
    assert.equal(p.offer?.label, label)
    p.offer.go()
  }
  const last = () => folk.said.at(-1)
  const mount = () => {
    p.mode = {name:'ride', step:() => 0, pose() {}}
    world.riding = 'horse'
    tick()
  }
  const down = () => {
    world.riding = p.mode = null
    tick()
  }
  const move = ([x, z]) => {
    Object.assign(steed, {x, z})
    Object.assign(p, {x, z})
    tick()
  }
  const round = (wait = 0.1) => {
    move(gates[0])
    p.acts.find(a => a.label === 'Start the round').go()
    for (const g of gates) move(g), tick(wait)
  }
  const ask = () => (face(), press('Ask about the horse'), press('Take him for a run'))
  const home = () => (move(HOME), down(), face())
  face()
  tick()
  world.pitis = 10
  return {...f, world, cycle, dock, law, wary, steed, horse, face, press, last, mount, down, move, round, ask, home, groom:part.alang.alang, keep:part.alang.keep, recall:part.alang.recall}
}

test('he asks, rides the round, gives the horse back and is paid once a day', async () => {
  const f = await yard()
  f.part.today.recall({today:{day:1, done:[], pick:'horse'}})
  const goal = () => f.part.today.today.goal
  assert.deepEqual(goal(), AT)
  f.ask()
  assert.ok(f.world.leave())
  f.mount()
  assert.equal(f.last(), 'He has my leave!')
  assert.deepEqual(goal(), gates[0])
  f.move(gates[0])
  f.p.acts.find(a => a.label === 'Start the round').go()
  f.tick()
  assert.deepEqual(goal(), gates[1])
  for (const g of gates.slice(1)) f.move(g), f.tick(0.1)
  assert.deepEqual(goal(), AT)
  assert.equal(f.world.pitis, 10)
  assert.ok(!f.part.today.today.done.has('horse'), 'the task waits for the horse to come back')
  f.home()
  f.press('Give the horse back')
  assert.equal(f.world.pitis, 14)
  assert.equal(f.last(), 'Look at him, he’s happy. Thank you.')
  assert.ok(f.part.today.today.done.has('horse'))
  assert.ok(!f.world.leave())
  f.face()
  f.press('Ask about the horse')
  assert.match(f.last(), /4 pitis today/)
  f.press('Take him for a run')
  f.mount()
  f.round(0.05)
  f.home()
  f.press('Give the horse back')
  assert.equal(f.last(), 'Faster than last time. Don’t tell the Sultan.')
  assert.equal(f.world.pitis, 14)
  f.dock.day = 2
  f.ask()
  f.press('Give the horse back')
  assert.equal(f.last(), 'Back already? No round, no pay.')
  assert.equal(f.world.pitis, 14)
  f.ask()
  f.mount()
  f.round()
  f.home()
  f.press('Give the horse back')
  assert.equal(f.world.pitis, 18)
})

test('he refuses a hunted man, a man just called a thief, and when the horse is away', async () => {
  const f = await yard(), ask = () => (f.face(), f.press('Ask about the horse'), f.last())
  f.law.level = 1
  assert.equal(ask(), 'Not with the guards behind you.')
  f.law.level = 0
  f.wary.add('alang')
  assert.equal(ask(), 'Not to you. I heard what she shouted.')
  f.wary.clear()
  Object.assign(f.steed, {x:40, z:-60})
  assert.equal(ask(), 'Where is he? Bring him back first.')
  assert.ok(!f.world.leave())
  f.tick()
  assert.equal(f.p.offer.label, 'Ask about the horse')
})

test('the offer is for the man who asked, and he checks again before he agrees', async () => {
  const f = await yard()
  f.press('Ask about the horse')
  f.world.holder = 'damar'
  f.tick()
  assert.equal(f.p.offer.label, 'Ask about the horse')
  f.world.holder = null
  f.tick(15)
  for (const [on, off, line] of [
    [() => f.law.level = 1, () => f.law.level = 0, 'Not with the guards behind you.'],
    [() => f.wary.add('alang'), () => f.wary.clear(), 'Not to you. I heard what she shouted.'],
    [() => f.steed.x = 40, () => f.steed.x = HOME[0], 'Where is he? Bring him back first.']
  ]) {
    f.face()
    f.press('Ask about the horse')
    on()
    f.press('Take him for a run')
    assert.equal(f.last(), line)
    assert.ok(!f.world.leave())
    off()
  }
  f.ask()
  assert.ok(f.world.leave())
})

test('no round without leave, and another man does not have it', async () => {
  const f = await yard()
  f.mount()
  assert.equal(f.last(), 'Hey! He’s not yours to call!')
  f.move(gates[0])
  assert.deepEqual(f.p.acts.map(a => a.label).filter(l => /round|race/.test(l)), [])
  f.home()
  f.ask()
  f.world.holder = 'damar'
  assert.ok(!f.world.leave())
  f.press('Ask about the horse')
  f.world.holder = null
  assert.ok(f.world.leave())
})

test('he shouts at a whistle without leave, and not with it', async () => {
  const f = await yard()
  f.horse.come = {}
  f.tick()
  assert.equal(f.last(), 'Hey! He’s not yours to call!')
  f.horse.come = null
  f.ask()
  const n = f.folk.said.length
  f.horse.come = {}
  f.tick()
  assert.equal(f.folk.said.length, n)
})

test('straying ends the leave and the round, but the way home and the loop do not', async () => {
  for (let k = 0; k <= 1; k += 0.05) assert.ok(!strayed([HOME[0] + (gates[0][0] - HOME[0]) * k, HOME[1] + (gates[0][1] - HOME[1]) * k]))
  for (const g of gates) assert.ok(!strayed(g))
  for (const far of [[0, 5], [-209, -79]]) assert.ok(strayed(far), String(far))
  const f = await yard(), told = []
  f.p.tell = line => told.push(line)
  f.ask()
  f.mount()
  f.move(gates[0])
  f.p.acts.find(a => a.label === 'Start the round').go()
  f.move([-209, -79])
  assert.ok(!f.world.leave())
  assert.deepEqual(told, ['This isn’t the way. They’ll think I stole him.'])
  f.tick()
  assert.equal(f.part.race.race.next, null)
  f.home()
  f.world.holder = 'wan'
  f.ask()
  f.mount()
  f.move([-209, -79])
  assert.equal(told[1], 'Too far. Pak Alang won’t pay me for this.')
})

test('he works by day, never comes or goes in view, and waits for a horse that is out', async () => {
  const f = await yard({time:19}), {person} = f.groom
  assert.equal(person.gone, true)
  f.cycle.time = 8
  f.tick()
  assert.equal(person.gone, true, 'the player is looking')
  f.p.x = 200
  f.tick()
  assert.equal(person.gone, false)
  f.ask()
  f.cycle.time = 22
  f.p.x = 200
  f.tick()
  assert.equal(person.gone, false, 'he waits')
  f.face()
  f.press('Give the horse back')
  f.tick()
  assert.equal(person.gone, false, 'he does not vanish in front of him')
  f.p.x = 200
  f.tick()
  assert.equal(person.gone, true)
})

test('a round that is done but not paid is saved, and an old save has no leave', async () => {
  const a = await yard()
  a.ask()
  a.mount()
  a.round()
  a.down()
  a.part.keep = a.keep
  const world = {...a.world}, hero = Object.assign(a.p, {did:new Set()})
  assert.ok(keeper({hero, world}).save())
  const s = saved(), b = await yard()
  assert.deepEqual(s.more.alang, {leave:{who:'damak', done:true, fast:false}, paid:0})
  b.recall(s.more)
  b.home()
  b.press('Give the horse back')
  assert.equal(b.world.pitis, 14)
  const c = await yard()
  for (const old of [{}, {alang:null}, {alang:{leave:7, paid:'x'}}]) {
    c.recall(old)
    c.face()
    c.tick()
    assert.ok(!c.world.leave())
    assert.equal(c.p.offer.label, 'Ask about the horse')
  }
})

test('with leave, getting on calls no guard, and without it they come', async () => {
  for (const ok of [true, false]) {
    const blamed = [], [x, z, yaw] = HOME
    const f = await field(loadRide, {x:x + Math.cos(yaw) * 1.1, z:z - Math.sin(yaw) * 1.1}), h = f.part.herd.find(o => o.name === 'horse')
    Object.assign(f.world, {blame:n => blamed.push(n), leave:() => ok})
    await f.loaded(() => h.steed)
    f.tick()
    f.p.offer.go()
    assert.ok(f.tick(8, () => f.world.riding))
    assert.deepEqual(blamed, ok ? [] : [1])
  }
})

test('with leave, the guards judge what he did and not the horse', async () => {
  for (const [ok, line] of [[true, 'You there! Stop throwing things at people.'], [false, 'That is not your horse. Get down!']]) {
    const steed = {x:-8, z:-34, y:ground(-8, -34), speed:0}
    const f = await field(loadWanted, {x:-8, z:-34, y:ground(-8, -34), also:[{herd:[{name:'horse', steed}]}]})
    f.world.leave = () => ok
    f.p.mode = {name:'ride', step:() => 0, pose() {}}
    f.tick(1)
    trouble(1, 'throw')
    f.tick(40, () => f.folk.said.length)
    assert.equal(f.folk.said[0], line)
    f.tick(8, () => f.part.hunted)
    assert.equal(f.part.hunted, !ok)
  }
})

test('the horse words name no race, in either language', () => {
  const lines = [COURSES.horse.name, ...COURSES.horse.words, TASKS.horse.label, TASKS.horse.line]
  for (const l of lines) assert.ok(MS[l] && !/race|lumba/i.test(l + MS[l]), l)
  assert.deepEqual(COURSES.ship.words, ['Start race', 'Cancel race', 'Race cancelled'])
})
