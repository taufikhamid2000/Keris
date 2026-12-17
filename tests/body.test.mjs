import assert from 'node:assert/strict'
import test from 'node:test'
import {solids,solid,topAt,blocked,support,ledge,climbPose,climbTime,STEP} from '../src/body.js'

const reset=()=>{solids.length=0}
const north=0

test('standing tops are the highest within one step', () => {
 reset();solid(0,0,2,2,0,.3);solid(0,0,2,2,0,1.6)
 assert.equal(topAt(1,1,0),.3)
 assert.equal(topAt(1,1,1.2),1.6)
 assert.equal(topAt(5,5,0),-Infinity)
 assert.equal(support(1,1,0,-1),.3)
})

test('stairs are a run of steps, a wall is not', () => {
 reset()
 for(let k=0;k<6;k++)solid(0,k*.25,1,k*.25+.25,-3,.27*(k+1))
 let feet=0
 for(let k=0;k<6;k++){
  const z=k*.25+.12
  assert.ok(!blocked(.5,z,Math.max(feet,topAt(.5,z,feet))),'step '+k)
  feet=topAt(.5,z,feet)
 }
 assert.ok(Math.abs(feet-1.62)<1e-9)
 reset();solid(0,0,4,.3,0,2.4)
 assert.ok(blocked(2,-.1,0))
})

test('a ledge in reach is climbed onto, one too high or roofed is not', () => {
 reset();solid(-2,-3,2,-1,0,.98)
 const t=ledge(0,0,north,0)
 assert.ok(t&&t.y===.98&&t.z<=-1&&t.z>=-3)
 reset();solid(-2,-3,2,-1,0,4.2)
 assert.equal(ledge(0,0,north,0),null)
 reset();solid(-2,-3,2,-1,0,1.2);solid(-2,-3,2,-1,1.3,5)
 assert.equal(ledge(0,0,north,0),null,'no room on top')
 reset();solid(-2,-.6,2,-.25,0,.98)
 assert.ok(ledge(0,0,north,0),'a thin wall right in front')
})

test('a climb rises first, then moves over the lip, and ends on the ledge', () => {
 const from={x:0,y:0,z:0},to={x:0,y:1,z:-1},dur=climbTime(1)
 assert.ok(dur>.35&&dur<.6)
 const mid=climbPose(from,to,dur*.4,dur)
 assert.ok(mid.y>.5&&mid.z===0)
 assert.deepEqual(climbPose(from,to,dur,dur),to)
})
