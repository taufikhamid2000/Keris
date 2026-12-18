import assert from 'node:assert/strict'
import test from 'node:test'
import {pose,scatter,role,flee,along,CALM,VOLLEY} from '../src/crowd.js'

// life.js paints textiles on a 2D canvas. A blank stand-in is enough here.
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {scene,obstacles}=await import('../src/craft.js')
const {life,motion,routes,crowd}=await import('../src/life.js')
const before=scene.children.length,blocked=obstacles.length
life()
const actors=scene.children.slice(before)
const people=actors.filter(g=>g.name==='resident'||g.name==='walker'),birds=actors.filter(g=>g.name==='bird')

const round=v=>Math.round(v*1e6)/1e6
function snapshot(){
 const out=[]
 for(const g of actors)g.traverse(o=>{
  out.push(...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray())
 })
 return out.map(round)
}
const T=37.3,clock=[0,.5,1.2,1.6,2.4,4,5,5.4,6.5,9]

test('the cast has people and birds', () => {
 assert.equal(people.length,18)
 assert.equal(birds.length,13)
})

test('null restores the calm market at once and leaves collision untouched', () => {
 motion(T);const calm=snapshot()
 motion(T,6);assert.notDeepEqual(snapshot(),calm)
 motion(T,null);assert.deepEqual(snapshot(),calm)
 motion(T,undefined);assert.deepEqual(snapshot(),calm)
 assert.equal(obstacles.length,blocked+16)
})

test('zero is the start of the volley and matches the calm pose', () => {
 motion(T);const calm=snapshot()
 motion(T,0);assert.deepEqual(snapshot(),calm)
})

test('null, volley, null, replay gives identical frames', () => {
 const run=()=>clock.map(s=>(motion(T+s,s),snapshot()))
 motion(T,null)
 const first=run()
 motion(T+20,null)
 const second=run()
 assert.deepEqual(second,first)
})

test('stationary people stay on their spot with feet on the ground', () => {
 motion(T);const spots=people.map(g=>[g.position.x,g.position.y,g.position.z])
 for(const s of clock){
  motion(T+s,s)
  people.forEach((g,i)=>{
   assert.ok(g.position.y>=0&&g.position.y<.03)
   if(g.name==='resident'){ // no legs: anchored stall keepers, porters and onlookers
    assert.equal(g.position.x,spots[i][0]);assert.equal(g.position.z,spots[i][2])
   }
  })
 }
})

test('reactions build in order: look, splash, cover at the pier hit', () => {
 const merchant={x:-2.49,z:5.26,gesture:1,walk:0}
 const waterside={x:5.85,z:-3.11,gesture:1,walk:0}
 assert.equal(role(merchant),'merchant');assert.equal(role(waterside),'waterside')
 assert.equal(pose(merchant,null),CALM)
 assert.ok(pose(merchant,1).look>.2)
 assert.equal(pose(merchant,1).crouch,0)
 const early=pose(waterside,pose(waterside,0).halt+.15)
 assert.ok(early.lean<0,'near the water they recoil first')
 assert.ok(pose(waterside,2.6).turn>.8)
 assert.ok(pose(waterside,2.6).crouch>pose(merchant,2.6).crouch*.8)
 const late=pose(merchant,7)
 assert.ok(late.crouch>.95&&late.cover>.95&&late.lean>.2)
 // People closer to the splash react sooner.
 assert.ok(pose(waterside,0).halt<pose({x:-14.93,z:8.42,gesture:0,walk:0},0).halt)
})

test('birds lift and spread after the splash, calm before it', () => {
 assert.deepEqual(scatter(null,1),{rise:0,spread:0,flap:0})
 assert.equal(scatter(1,1).rise,0)
 const a=scatter(3,1),b=scatter(8,1)
 assert.ok(a.rise>0&&a.flap>.9)
 assert.ok(b.rise>a.rise&&b.spread>a.spread)
})

test('people take cover at the waist without scaling their heads or lifting their feet',()=>{
 function measure(g){
  g.updateMatrixWorld(true)
  const head=g.getObjectByName('head'),m=head.matrixWorld
  return {y:m.elements[13],scale:round(m.getMaxScaleOnAxis()),feet:g.position.y}
 }
 motion(T)
 const calm=people.map(measure)
 motion(T+7,7)
 people.forEach((g,i)=>{
  const ducking=measure(g)
  assert.ok(ducking.y<calm[i].y-.12)
  assert.equal(ducking.scale,calm[i].scale)
  assert.equal(ducking.feet,0)
 })
})

test('after the first shot the crowd runs inland along its route, and comes back when the volley ends', () => {
 const p={x:1,z:-3,gesture:0,walk:0}
 assert.equal(flee(p,null),0)
 assert.equal(flee(p,VOLLEY.water),0)
 assert.ok(flee(p,8)>10)
 assert.ok(flee({x:-2.5,z:5,gesture:1,walk:0},VOLLEY.water+1)===0,'stall keepers hold on until the pier is hit')
 const q=along([[0,0,0],[0,0,-10],[-10,1,-10]],15)
 assert.deepEqual([q.x,q.y,q.z],[-5,.5,-10])
 assert.ok(along([[0,0,0],[0,0,-10]],20).end)
 motion(T);const calm=snapshot()
 routes((x,z)=>[[x,0,z],[x-60,0,z]])
 motion(T+16,16)
 assert.ok(crowd().every(p=>p.body.position.x<p.x-20))
 motion(T,null)
 assert.deepEqual(snapshot(),calm)
 routes(null)
})
