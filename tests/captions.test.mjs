import assert from 'node:assert/strict'
import test from 'node:test'
import {caption, describe, hear, newCaptions} from '../src/captions.js'
import {LOCK, FINISH, advance, act, goals, newVolley} from '../src/volley.js'

function play(route=[]){
  const s=newVolley(),c=newCaptions(),seen=[]
  const step=1/30
  while(s.seconds<FINISH){
    for(const g of route)if(s[g.key]===null&&s.seconds>=g.at)hear(c,act(s,g.x,g.z),undefined,s.seconds)
    advance(s,step,(id,v)=>hear(c,id,v,s.seconds,s.boat!==null))
    const text=caption(c,s.seconds)
    if(text&&seen.at(-1)!==text)seen.push(text)
  }
  return seen
}

test('every story sound has a caption; unknown cues stay silent', () => {
  for(const id of ['gun','splash','wood','knock','boat'])assert.match(describe(id,undefined,0),/^\[.+\]$/)
  assert.equal(describe('orders'),'')
  assert.notEqual(describe('knock','quay',15),describe('knock',undefined,2))
  assert.notEqual(describe('gun',undefined,LOCK),describe('gun',undefined,0))
})

test('a run with nothing done reads as cannon, splash, knocking, pier, knocking, last shot', () => {
  assert.deepEqual(play(),[
    '[Cannon fire offshore]','[A shot hits the water]','[Three knocks, then two]',
    '[Cannon fire offshore]','[A shot smashes into the pier]','[Three knocks, then two]',
    '[The guns fire again]','[The shot smashes the covered sampan]'
  ])
})

test('the early double save hears the rope part and the answer under the quay', () => {
  const [boat,orders]=goals
  const seen=play([{...boat,at:1},{...orders,at:6}])
  assert.ok(seen.includes('[The rope parts]'))
  assert.ok(seen.includes('[Knocks under the quay: three, then two]'))
  assert.equal(seen.at(-1),'[The shot hits empty water]')
  assert.ok(!seen.includes('[Three knocks, then two]'),'no knocks from an empty berth')
})

test('captions fade on the story clock and can be switched off', () => {
  const c=newCaptions()
  hear(c,'gun',undefined,0)
  assert.equal(caption(c,2.5),'[Cannon fire offshore]')
  assert.equal(caption(c,2.7),'')
  assert.equal(caption(c,1,false),'')
  assert.equal(caption(null,1),'')
})
