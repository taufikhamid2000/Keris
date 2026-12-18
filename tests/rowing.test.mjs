import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {BOAT,LAUNCH,FISH,row,ends,newCast,stepCast,biting}=await import('../src/rowing.js')
const {HERDS,KINDS}=await import('../src/fauna.js')
const {ground,onLand,riverZ}=await import('../src/land.js')
const {rng}=await import('../src/chickens.js')

test('a sampan picks up speed, rows faster with Shift and turns', () => {
 const a={hd:0,speed:0},b={hd:0,speed:0}
 for(let i=0;i<300;i++){row(a,0,1,false,1/30);row(b,0,1,true,1/30)}
 assert.ok(Math.abs(a.speed-BOAT.speed)<.05&&Math.abs(b.speed-BOAT.fast)<.05)
 const [mx,mz]=row(a,0,1,false,1/30)
 assert.ok(mz<0&&Math.abs(mx)<1e-9,'heading 0 rows like the camera faces')
 for(let i=0;i<30;i++)row(a,1,1,false,1/30)
 assert.ok(a.hd<0,'D turns right')
 assert.equal(ends(a).length,3)
})

test('every sampan starts in deep enough water', () => {
 for(const [x,z,hd] of LAUNCH)for(const [px,pz] of ends({x,z,hd}))assert.ok(ground(px,pz)<-1.3,'shallow at '+px.toFixed(1)+','+pz.toFixed(1))
})

test('a fish bites after a wait and has to be struck in time', () => {
 const c=newCast(rng(2),false)
 assert.ok(c.bite>=FISH.wait[0]&&c.bite<=FISH.wait[1])
 let said=[]
 for(let t=0;t<FISH.wait[1]+FISH.bite+1;t+=1/30){const r=stepCast(c,1/30);if(r)said.push(r);if(r==='gone')break}
 assert.deepEqual(said,['bite','gone'])
 const quick=newCast(rng(2),true)
 assert.ok(quick.bite<c.bite,'fish bite sooner from a boat')
 quick.t=quick.bite+.1;assert.ok(biting(quick))
})

test('animals live on dry land and the shy ones run', () => {
 for(const [kind,homes] of HERDS)for(const [x,z] of homes){
  if(kind==='bangau')continue
  assert.ok(onLand(x,z),kind+' at '+x+','+z)
 }
 assert.equal(KINDS.kerbau.shy,0,'buffalo only look')
 assert.ok(KINDS.kancil.shy>KINDS.kambing.shy)
})
