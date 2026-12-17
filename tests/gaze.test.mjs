import assert from 'node:assert/strict'
import test from 'node:test'
import {cueWanted, edgeCue, EARLY} from '../src/gaze.js'
import {LOCK, IMPACT, FINISH, newVolley} from '../src/volley.js'

const at=(seconds,boat=null,orders=null)=>({...newVolley(),seconds,boat,orders})

test('the cue waits for LOCK, or for both tasks after 14 s, and ends at IMPACT', () => {
 assert.equal(cueWanted(null),false)
 assert.equal(cueWanted(at(EARLY+1)),false)
 assert.equal(cueWanted(at(EARLY+1,3)),false)
 assert.equal(cueWanted(at(EARLY+1,null,4)),false)
 assert.equal(cueWanted(at(EARLY-.01,3,9)),false)
 assert.equal(cueWanted(at(EARLY,3,9)),true)
 for(const route of [[],[3],[null,4],[3,9]]){
  assert.equal(cueWanted(at(LOCK-.01,...route)),route.length===2&&route[0]!==null,'before LOCK '+route)
  assert.equal(cueWanted(at(LOCK,...route)),true,'from LOCK '+route)
  assert.equal(cueWanted(at(IMPACT-.01,...route)),true)
  assert.equal(cueWanted(at(IMPACT,...route)),false)
  assert.equal(cueWanted(at(FINISH,...route)),false)
 }
 assert.equal(cueWanted(newVolley()),false,'fresh replay')
})

const W=1280,H=800,fx=1.2,fy=1.92
test('nothing to show while the berth is in view', () => {
 assert.equal(edgeCue([0,-1,-8],fx,fy,W,H),null)
 assert.equal(edgeCue([3,-.5,-8],fx,fy,W,H),null)
})

test('off to the side or behind, the cue sits on that edge and points the shorter way', () => {
 const right=edgeCue([9,-.4,-4],fx,fy,W,H)
 assert.equal(Math.round(right.x),W-34)
 assert.ok(Math.abs(right.angle)<.2)
 const left=edgeCue([-9,-.4,-4],fx,fy,W,H)
 assert.equal(Math.round(left.x),34)
 assert.ok(Math.abs(Math.abs(left.angle)-Math.PI)<.2)
 const behindLeft=edgeCue([-1,-.6,6],fx,fy,W,H)
 assert.deepEqual([Math.round(behindLeft.x),behindLeft.y,behindLeft.angle],[34,H/2,Math.PI])
 const behindRight=edgeCue([1,-.6,6],fx,fy,W,H)
 assert.deepEqual([Math.round(behindRight.x),behindRight.y,behindRight.angle],[W-34,H/2,0])
})

test('looking up at the sky, the cue sits at the bottom and points down', () => {
 const down=edgeCue([0,-8,-3],fx,fy,W,H)
 assert.equal(Math.round(down.y),H-34)
 assert.ok(Math.abs(down.angle-Math.PI/2)<.01)
})

test('portrait phone keeps the cue on screen', () => {
 for(const p of [[9,-.4,-4],[-1,0,5],[0,-8,-3],[5,5,-1]]){
  const c=edgeCue(p,2.4,1.2,390,844)
  assert.ok(c.x>=34-1e-9&&c.x<=390-34+1e-9&&c.y>=34-1e-9&&c.y<=844-34+1e-9,JSON.stringify(c))
 }
})
