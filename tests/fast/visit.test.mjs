import assert from 'node:assert/strict'
import test from 'node:test'
import './field.mjs'
const {beginVisit, notice, objective} = await import('../../jetty/src/opening.js')
const {keeper, saved, forget} = await import('../../jetty/src/save.js')

function start() {
  forget()
  const world = {opening:{line:7, sparred:true}}
  const dinner = {done:true, goal:{line:'travel'}}
  const hero = {x:5, feet:2, z:-42, yaw:0, heading:0, w:world, parts:[{dinner, keep:()=>({opening:world.opening})}]}
  hero.saveRace = keeper({hero, world}).save
  return hero
}

test('old saves, other holders and early travel do not start the visit', () => {
  const h = start()
  for (const [line, holder, done] of [[6,'damak',true],[7,'other',true],[7,'damak',false]]) {
    h.w.opening.line = line
    h.w.holder = holder
    h.parts[0].dinner.done = done
    beginVisit(h)
    assert.equal(h.w.opening.visit, undefined)
  }
  delete h.w.opening
  beginVisit(h)
  assert.equal(saved(), null)
})

test('all six orders survive a checkpoint after each step and an interrupted trip', () => {
  const keys = ['rice','prints','read']
  for (const a of keys) for (const b of keys.filter(k=>k!==a)) {
    const h = start()
    beginVisit(h)
    h.away = true
    h.x = 99
    const expected = {active:true}
    for (const key of [a,b,keys.find(k=>k!==a && k!==b)]) {
      assert.ok(notice(h,key))
      assert.equal(notice(h,key),false)
      expected[key] = true
      assert.equal(saved().x,5)
      h.w.opening = saved().more.opening
      assert.deepEqual(h.w.opening.visit,expected)
      h.w.opening.visit.active = false
      h.saveVisit()
      assert.equal(saved().more.opening.visit.active,false)
      h.away = false
      h.x = 5
      assert.ok(objective(h))
      beginVisit(h)
      h.away = true
      h.x = 99
    }
    notice(h,'done')
    h.w.opening = saved().more.opening
    assert.ok(h.w.opening.visit.done)
    h.w.opening.visit.active = h.away = false
    beginVisit(h)
    assert.equal(h.w.opening.visit.active,false)
    assert.equal(objective(h),null)
  }
})
