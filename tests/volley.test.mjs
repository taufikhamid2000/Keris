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

test('the sister is identified before a fast rescue, even with sound muted',()=>{
  const s=newVolley()
  assert.match(line(s),/sister/)
  s.seconds=2.23
  use(s,boat)
  assert.match(line(s),/sister/)
  s.seconds=3.99
  assert.doesNotMatch(line(s),/knock|signal|orders/i)
})

test('an early double save produces one full answering signal before the last shot',()=>{
  for(const [first,last] of [[boat,orders],[orders,boat]]){
    const s=newVolley(),events=[]
    const hear=(id,source)=>events.push(source??id)
    advance(s,2.23,hear)
    use(s,first)
    advance(s,7.43,hear)
    use(s,last)
    events.length=0
    advance(s,3.1,hear)
    assert.match(line(s),/code/)
    advance(s,1.5,hear)
    assert.match(line(s),/beneath/)
    assert.equal(line(s,true),'')
    advance(s,0,hear)
    advance(s,1.4,hear)
    assert.match(line(s),/berth/)
    advance(s,FINISH,hear)
    assert.deepEqual(events,['quay','quay','quay','quay','quay','gun','splash'])
  }
})

test('quay reply follows the same three-pause-two rhythm at different frame rates',()=>{
  for(const hz of [20,60,120]){
    const s=newVolley(),beats=[]
    use(s,boat)
    use(s,orders)
    while(s.seconds<LOCK){
      advance(s,1/hz,(_,source)=>{if(source==='quay')beats.push(s.seconds)})
    }
    assert.equal(beats.length,5)
    const expected=[14,14.19,14.38,14.95,15.14]
    beats.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<=1/hz+1e-8))
  }
})

test('single rescues and late double saves never start a partial reply',()=>{
  for(const [b,o] of [[null,null],[null,9],[2,null],[2,12.51],[13.36,8],[20.99,9]]){
    const s={boat:b,orders:o,seconds:Math.max(b??0,o??0)}
    const sounds=[]
    advance(s,LOCK-s.seconds,(id,source)=>sounds.push(source??id))
    assert.ok(!sounds.includes('quay'))
    assert.match(line(s),/fired/)
    if(b!==null && o!==null)assert.equal(outcome(s)[0],'In her own hand')
  }
})
