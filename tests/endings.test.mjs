import assert from 'node:assert/strict'
import test from 'node:test'
import {hints, loadEndings, marks, nextHint, recordEnding} from '../src/endings.js'

const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}}

test('endings are remembered once each and survive a reload', () => {
  const store=memory()
  let found=loadEndings(store)
  assert.deepEqual(found,[])
  found=recordEnding(store,found,3)
  found=recordEnding(store,found,0)
  found=recordEnding(store,found,3)
  assert.deepEqual(found,[0,3])
  assert.deepEqual(loadEndings(store),[0,3])
  assert.equal(marks(found),'◆ ◇ ◇ ◆')
})

test('blocked or corrupt storage never breaks the ending card', () => {
  const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}}
  assert.deepEqual(loadEndings(blocked),[])
  assert.deepEqual(recordEnding(blocked,[],2),[2])
  assert.deepEqual(loadEndings(null),[])
  for(const bad of ['{','"x"','[9,-1,1.5,"2",1]']){
    const s=memory();s.setItem('keris.endings',bad)
    assert.deepEqual(loadEndings(s),bad.startsWith('[')?[1]:[])
  }
})

test('the hint points at an ending not yet found, without naming it', () => {
  assert.equal(nextHint([]),hints[3])
  assert.equal(nextHint([3]),hints[1])
  assert.equal(nextHint([3,1,2]),hints[0])
  assert.match(nextHint([0,1,2,3]),/every ending/)
  for(const h of hints)assert.doesNotMatch(h,/answer|voice|target|hand/i)
})
