import assert from 'node:assert/strict'
import test from 'node:test'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const H=await import('../src/homes.js')
const K=await import('../src/kampung.js')
const {ground}=await import('../src/land.js')
const {rng}=await import('../src/chickens.js')

test('most houses have a family, always the same one', () => {
 const fams=K.HOUSES.map(H.household)
 assert.ok(fams.filter(f=>f.occupied).length>=8)
 assert.deepEqual(K.HOUSES.map(H.household),fams)
 for(const f of fams)assert.ok(f.occupied?f.size>=1&&f.size<=3:f.size===0)
})

test('families are out by day, in at dusk, asleep and barred at night, and a forced door stays open', () => {
 assert.equal(H.routine(10),'day');assert.equal(H.routine(19),'home');assert.equal(H.routine(23),'sleep');assert.equal(H.routine(3),'sleep')
 const home={occupied:true}
 assert.ok(H.barred(home,23,false));assert.ok(!H.barred(home,23,true));assert.ok(!H.barred(home,12,false))
 assert.ok(!H.barred({occupied:false},23,false))
 assert.ok(H.lamplit(home,19.5));assert.ok(!H.lamplit(home,23.5));assert.ok(!H.lamplit(home,12))
})

test('the door is on the front wall and the room is inside the walls', () => {
 for(const h of K.HOUSES){
  const f=K.frame(h,ground),d=H.door(f)
  assert.ok(Math.abs(Math.hypot(d.x-f.x,d.z-f.z)-f.D/2)<1e-6)
  assert.ok(H.inside(f,f.x,f.z,f.base+f.F))
  assert.ok(!H.inside(f,d.x+Math.sin(f.a)*1.5,d.z+Math.cos(f.a)*1.5,f.base+f.F),'a step out of the door is outside')
  const [lx,lz]=H.local(f,...H.world(f,1.2,-.7));assert.ok(Math.abs(lx-1.2)<1e-9&&Math.abs(lz+.7)<1e-9)
 }
})

test('a sleeping house wakes if you stand about in it, but not if you crouch', () => {
 const s={}
 for(let i=0;i<50;i++)assert.equal(H.stir(s,23,false,.1,true),null)
 let out=null
 for(let i=0;i<30&&!out;i++)out=H.stir(s,23,false,.1,false)
 assert.equal(out,'woke')
 assert.equal(H.stir({},19,true,.1,true),'seen')
})

test('a search turns up pitis and sometimes goods worth having', () => {
 const r=rng(5)
 for(const kind of Object.keys(H.LOOT))for(let i=0;i<20;i++){
  const l=H.loot(kind,r),[[lo,hi],items]=H.LOOT[kind]
  assert.ok(l.pitis>=lo&&l.pitis<=hi)
  assert.ok(l.item===null||items.includes(l.item))
 }
})
