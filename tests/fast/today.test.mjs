import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
const {daily, loadToday, TASKS} = await import('../../jetty/src/today.js')
const {MS} = await import('../../jetty/src/words.js')

const key = code => window.dispatchEvent(new window.KeyboardEvent('keydown', {code, cancelable:true, bubbles:true}))
const rows = () => [...document.querySelectorAll('#today nav button')]
const row = id => rows().find(b => b.querySelector('span').textContent === TASKS[id].label)
async function morning(day = 1) {
  document.getElementById('today')?.remove()
  const dock = {day, hold:{freight:[]}, fleet:{list:[{kind:'china', b:{x:40, z:330}}]}}, battle = {hunt:null, isle:() => 'the big island'}
  const kapal = {b:{x:-286, z:4}, sailing:false}, fight = {teacher:{b:{x:-24, z:-55}}}
  const f = await field(loadToday, {also:[{dock}, {battle}, {kapal}, {fight}]})
  f.tick()
  return {...f, dock, battle, kapal, today:f.part.today}
}

test('every day has five different tasks, each in both languages', () => {
  const seen = new Set()
  for (let d = 1; d < 40; d++) {
    const l = daily(d)
    assert.equal(new Set(l).size, 5)
    for (const id of l) assert.ok(TASKS[id], id), seen.add(id)
  }
  assert.equal(seen.size, Object.keys(TASKS).length)
  for (const {label, line} of Object.values(TASKS)) assert.ok(MS[label] && MS[line], label)
})

test('he opens the list, marks a task, finishes it, and gets new ones in the morning', async () => {
  const {p, today, world, tick, dock} = await morning()
  key('KeyO')
  assert.equal(world.halt, true)
  row('fish').click()
  assert.equal(world.halt, false)
  assert.deepEqual([today.pick, today.goal], ['fish', [0.72, 7.3]])
  tick()
  assert.equal(document.getElementById('task').hidden, false)
  p.done('fish')
  assert.equal(today.pick, null)
  today.open()
  assert.match(row('fish').textContent, /✓/)
  key('Escape')
  dock.day = 2
  tick()
  assert.equal(today.done.size, 0)
  assert.deepEqual(today.ids, daily(2))
})

test('cargo and hunts point to the clerk, the ship and then the place, and every task has a place', async () => {
  const {today, dock, battle, kapal, tick} = await morning()
  today.open()
  row('cargo').click()
  assert.deepEqual(today.goal, [-290.6, 8.6])
  dock.hold.freight.push({what:'rice', to:'hilir', n:4, pay:20})
  assert.deepEqual(today.goal, [-286, 4])
  kapal.sailing = true
  assert.deepEqual(today.goal, [409.4, -11.9])
  dock.hold.freight[0].to = 'china'
  assert.deepEqual(today.goal, [40, 330])
  for (const id of Object.keys(TASKS)) {
    today.open()
    today.close()
    const part = {today:{day:1, done:[], pick:id}}
    battle.hunt = id === 'hunt' ? {isle:1, on:true} : null
    ;(await morning()).part.recall(part)
  }
  dock.day = 2
  tick()
  assert.equal(today.pick, 'cargo', 'a marked task stays until it is done')
})

test('the list is kept in the saved game and an old save still opens', async () => {
  const a = await morning()
  a.today.open()
  row('spar').click()
  a.p.done('fish')
  const kept = JSON.parse(JSON.stringify(a.part.keep()))
  const b = await morning()
  b.part.recall({})
  b.part.recall(kept)
  b.tick()
  assert.deepEqual([b.today.pick, [...b.today.done]], ['spar', ['fish']])
})
