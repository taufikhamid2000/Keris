import assert from 'node:assert/strict'
import test from 'node:test'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const I=await import('../src/ikan.js')
const {rng}=await import('../src/chickens.js')
const {ground,inland}=await import('../src/land.js')
const {WRECKS}=await import('../src/seabed.js')

test('each water has its own fish, and weights stay in range', () => {
 const random=rng(3)
 for(const water of ['river','sea','deep']){
  const seen=new Set()
  for(let i=0;i<400;i++){
   const f=I.hook(water,random),s=I.SPECIES.find(q=>q.id===f.id)
   seen.add(s.water)
   assert.ok(f.kg>=s.kg[0]-.01&&f.kg<=s.kg[1]+.01,f.id)
   assert.equal(f.big,f.kg>=s.big)
  }
  assert.deepEqual([...seen].sort(),water==='deep'?['deep','sea']:[water])
 }
})

const play=(fish,policy)=>{const r=I.newReel(fish,()=>.3);for(let i=0;i<3000;i++){const out=I.reel(r,1/30,policy(r));if(out)return out}return 'timeout'}

test('a small fish comes in if you just hold; a big one snaps the line unless you ease off', () => {
 const small={id:'selar',kg:.2,pull:.3},big={id:'tenggiri',kg:12,pull:1.2}
 assert.equal(play(small,()=>true),'landed')
 assert.equal(play(big,()=>true),'snap')
 assert.equal(play(big,r=>r.tension<.55),'landed')
 assert.equal(play(small,()=>false),'lost')
})

test('the catch book keeps the biggest of each kind', () => {
 const book={}
 assert.ok(I.record(book,{id:'kerapu',kg:3}))
 assert.ok(!I.record(book,{id:'kerapu',kg:2}))
 assert.equal(book.kerapu,3)
})

test('the wrecks lie in deep sea water', () => {
 for(const w of WRECKS){
  assert.ok(ground(w.x,w.z)<-6,w.id)
  assert.ok(inland(w.x,w.z)<-10,w.id)
  assert.ok(w.x<44,w.id)
 }
})
