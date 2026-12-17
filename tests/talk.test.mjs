import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {FOLK,listener,chat,next,toward,TALK}=await import('../src/talk.js')
const {onLand,ROUTES}=await import('../src/land.js')

test('you talk to the person you face, not the one behind you', () => {
 const a={x:0,z:-2},b={x:0,z:2}
 assert.equal(listener([a,b],0,0,0),a)
 assert.equal(listener([a,b],0,0,Math.PI),b)
 assert.equal(listener([a],0,0,0,1),null)
 const close={x:0,z:1}
 assert.equal(listener([close],0,0,0),close,'very close counts from any side')
})

test('a conversation steps through every line and then ends', () => {
 const f=FOLK[0]
 let c=chat(f),seen=[f.lines[c.line]]
 while((c=next(c)))seen.push(f.lines[c.line])
 assert.deepEqual(seen,f.lines)
 assert.ok(Math.abs(toward({x:0,z:0},0,5))<1e-9)
 assert.ok(TALK.leave>TALK.reach)
})

test('everyone stands on reachable ground clear of the paths', () => {
 const segment=(x,z,[a,b],[c,d])=>{const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-t*dx,z-b-t*dz)}
 for(const f of FOLK){
  assert.ok(f.lines.length>1&&f.lines.every(l=>l.length>10),f.id)
  if(f.x<-31)assert.ok(onLand(f.x,f.z),f.id+' on land')
  for(const r of Object.values(ROUTES))for(let i=1;i<r.length;i++)assert.ok(segment(f.x,f.z,r[i-1],r[i])>.9,f.id+' blocks a path')
 }
})
