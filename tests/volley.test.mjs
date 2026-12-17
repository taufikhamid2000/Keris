import assert from 'node:assert/strict'
import test from 'node:test'
import {LOCK, IMPACT, FINISH, act, advance, cues, goals, line, nearby, newVolley, outcome} from '../src/volley.js'

const use=(s,{x,z})=>act(s,x,z)
const [boat,orders]=goals

test('only nearby targets can be used, once, even at time zero',()=>{
  const s=newVolley()
  assert.equal(nearby(null,boat.x,boat.z),undefined)
  assert.equal(act(s,boat.x-1.7,boat.z),undefined)
  assert.equal(act(s,boat.x-1.67,boat.z),'boat')
  assert.equal(s.boat,0)
  assert.equal(use(s,boat),undefined)
  assert.match(line(s),/sister/)
})

test('both targets lock at the last gun flash, before impact',()=>{
  const s=newVolley()
  s.seconds=LOCK-.001
  assert.equal(use(s,orders),'orders')
  s.seconds=LOCK
  assert.equal(use(s,boat),undefined)
  assert.ok(IMPACT>LOCK && FINISH>IMPACT)
  assert.equal(outcome(s)[0],'The third target')
})

test('four outcomes and either route to the double save',()=>{
  for(const [route,title] of [
    [[], 'No answer'],[[boat], 'A voice on the water'],[[orders], 'The third target'],
    [[boat,orders], 'In her own hand'],[[orders,boat], 'In her own hand']
  ]){
    const s=newVolley()
    for(const g of route){
      advance(s,3,()=>{})
      assert.equal(use(s,g),g.key)
    }
    advance(s,FINISH,()=>{})
    assert.equal(outcome(s)[0],title)
    assert.equal(line(s),'')
  }
})

test('cues are emitted once across skipped frames and pauses, with a fresh clock on replay',()=>{
  const run=steps=>{
    const s=newVolley(),played=[]
    for(const dt of steps)advance(s,dt,id=>played.push(id))
    return played
  }
  const expected=cues.map(([,sound])=>sound)
  assert.equal(expected.filter(x=>x==='gun').length,3)
  assert.deepEqual(run([FINISH]),expected)
  assert.deepEqual(run([0,1.2,0,3.8,16,3,0,2.5]),expected)
})

test('no more knocks from an empty berth',()=>{
  const s=newVolley(),played=[]
  use(s,boat)
  advance(s,FINISH,id=>played.push(id))
  assert.equal(played.includes('knock'),false)
  assert.equal(played.includes('wood'),true)
})
