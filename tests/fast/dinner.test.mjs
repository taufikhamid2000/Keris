import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {field} from './field.mjs'
const {ASKS, loadDinner} = await import('../../jetty/src/dinner.js')
const {REST} = await import('../../jetty/src/pusaka.js')
const {keeper, saved} = await import('../../jetty/src/save.js')
const {MS} = await import('../../jetty/src/words.js')
const RIGHT = {seat:0, wash:1, how:0}

async function house({on = true, recall, time = 20} = {}) {
  const law = {nav:{}, level:0, hunted:false}, cycle = {time}, guards = []
  const hands = {held:null}
  const f = await field(loadDinner, {x:30, z:-60, y:REST.y, also:[law, {cycle}, {guards}, {hands}]}), {p, part, folk, world, tick} = f, {dinner} = part, told = []
  p.tell = line => told.push(line)
  if (recall) part.recall(recall)
  tick()
  if (on) dinner.begin()
  const out = () => (Object.assign(p, {x:30, z:-60, mode:null}), tick(0.1))
  const into = () => (Object.assign(p, {x:-13.3, z:-42.9, heading:-1.3, turned:-1.3, yaw:-1.3 + Math.PI, mode:null}), tick(0.1))
  if (on) await f.loaded(() => dinner.ready || dinner.done)
  tick()
  const choose = (ask, ok = true) => {
    assert.ok(tick(12, () => p.offer && p.acts.length), ask)
    assert.equal(p.offer.label, ASKS[ask][0][0])
    const first = (RIGHT[ask] === 0) === ok
    first ? p.offer.go() : p.acts.find(a => a.key === 'R').go()
    tick()
  }
  const finish = () => assert.ok(tick(20, () => !dinner.phase))
  return {...f, law, cycle, guards, hands, dinner, told, out, into, choose, finish}
}

test('nothing shows until it is switched on, and an old save stays as it was', async () => {
  for (const recall of [undefined, {}, {dinner:null}]) {
    const {dinner, into, p, tick} = await house({on:false, recall})
    into()
    tick(1)
    assert.deepEqual([dinner.goal, dinner.on, dinner.here, dinner.ready, p.offer], [null, false, false, false, null])
  }
})

test('all three right, then none right, and both finish', async () => {
  for (const [ok, line, n] of [[true, 'You were quiet today.', 3], [false, 'You’re strange tonight.', 0]]) {
    const {dinner, into, choose, finish, folk, told, p, tick} = await house()
    dinner.begin()
    assert.equal(dinner.goal.line, 'Go home and eat')
    into()
    for (const ask of ['seat', 'wash', 'how']) choose(ask, ok)
    finish()
    assert.deepEqual(folk.said, [line])
    assert.deepEqual([dinner.done, dinner.right, dinner.here], [true, n, false])
    assert.equal(told.filter(l => l.startsWith('Wrong')).length, 3 - n)
    assert.ok(told.includes('I don’t know her name. I can’t ask.'))
    assert.ok(p.fed > 0)
    assert.equal(dinner.goal.line, 'Take up the keris')
    tick()
    assert.equal(p.offer, null)
  }
})

test('she is there only in the evening, for Damak, alone and with no trouble', async () => {
  const {dinner, into, out, cycle, law, guards, folk, world} = await house(), look = () => (out(), into(), dinner.here)
  assert.equal(look(), true)
  for (const [on, off] of [
    [() => cycle.time = 12, () => cycle.time = 20],
    [() => law.level = 1, () => law.level = 0],
    [() => guards.push({x:-14, z:-43}), () => guards.length = 0],
    [() => folk.list.push({x:-14, z:-43}), () => folk.list.length = 0],
    [() => world.holder = 'som', () => world.holder = null]
  ]) {
    on()
    assert.equal(look(), false)
    off()
    assert.equal(look(), true)
  }
  cycle.time = 12
  assert.equal(dinner.goal.line, 'Go home and eat, at dusk')
  world.holder = 'som'
  assert.equal(dinner.goal, null)
})

test('leaving halfway or a chase ends it, and it starts again from the beginning', async () => {
  const {dinner, into, out, choose, finish, p, law, tick} = await house()
  for (const stop of [() => p.press('KeyW'), () => law.level = 1]) {
    out()
    into()
    choose('seat', false)
    stop()
    assert.ok(tick(6, () => !p.mode))
    p.release('KeyW')
    law.level = 0
    assert.deepEqual([dinner.done, dinner.here], [false, false])
    Object.assign(p, {x:-13.3, z:-42.9})
    tick(1)
    assert.equal(dinner.here, false, 'not before he has gone out')
  }
  out()
  into()
  for (const ask of ['seat', 'wash', 'how']) choose(ask)
  finish()
  assert.equal(dinner.right, 3)
})

test('he puts down what he holds before he sits', async () => {
  const {dinner, into, p, hands, tick} = await house()
  into()
  hands.held = {}
  let put = 0
  p.acts = [{key:'G', go:() => put++}]
  p.offer.go()
  tick()
  assert.equal(put, 1)
  assert.equal(dinner.phase, null)
  hands.held = null
  tick()
  assert.equal(dinner.phase, 'sit')
})

test('each step is saved once, and the count comes back', async () => {
  const a = await house(), hero = Object.assign(a.p, {did:new Set()}), k = keeper({hero, world:a.world})
  a.p.saveRace = k.save
  const kept = () => saved().more.dinner
  k.save()
  assert.deepEqual(kept(), {on:true, met:false, done:false, right:0})
  a.into()
  a.choose('seat')
  assert.equal(k.save(), false, 'not in the middle')
  a.choose('wash', false)
  a.choose('how')
  a.finish()
  assert.deepEqual(kept(), {on:true, met:true, done:true, right:2})
  const b = await house({recall:saved().more})
  b.into()
  assert.deepEqual([b.dinner.done, b.dinner.right, b.dinner.here, b.p.offer], [true, 2, false, null])
})

test('every line has Malay', () => {
  const code = readFileSync(new URL('../../jetty/src/dinner.js', import.meta.url), 'utf8')
  const lines = [...code.matchAll(/"([^"]*)"/g)].map(m => m[1]).filter(l => / /.test(l) && /^[A-Z]/.test(l))
  assert.ok(lines.length > 14)
  for (const l of lines) assert.ok(MS[l], l)
})

test('mission 1 activates the next objective once and retains it after a save',async()=>{
  const {advance,objective}=await import('../../jetty/src/opening.js')
  const f=await house({on:false})
  const {p,world,folk,dinner,tick}=f
  const teacher={x:p.x,z:p.z,name:'Teacher'}
  p.parts.push({fight:{teacher:{b:teacher}}})
  world.opening={line:6,wait:0,sparred:true}
  assert.equal(dinner.on,false)
  advance(p,folk,()=>{},.1)
  assert.equal(dinner.on,true)
  assert.deepEqual(objective(p,teacher),dinner.goal)
  advance(p,folk,()=>{},.1)
  assert.equal(folk.said.length,1)
  const restored=await house({on:false,recall:JSON.parse(JSON.stringify(f.part.keep()))})
  restored.world.opening={...world.opening}
  assert.ok(restored.dinner.on)
  assert.deepEqual(objective(restored.p,teacher),dinner.goal)
  await f.loaded(()=>dinner.ready)
  tick()
  f.into()
  for(const name of ['seat','wash','how']) f.choose(name)
  f.finish()
  assert.equal(dinner.done,true)
  assert.deepEqual(objective(p,teacher).at,[REST.x,REST.z])
})
