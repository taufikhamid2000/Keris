import assert from 'node:assert/strict'
import test from 'node:test'
import {HORSE,newHerd,steer,roam,footprint,nearest} from '../src/horses.js'
import {rng} from '../src/chickens.js'

test('a ridden horse speeds up, gallops faster than it walks and turns toward the stick', () => {
 const [walker,runner]=newHerd([[0,0],[0,0]],rng(1))
 walker.a=runner.a=0
 let wz=0,rz=0
 for(let i=0;i<120;i++){wz+=steer(walker,0,1,1/30,false)[1];rz+=steer(runner,0,1,1/30,true)[1]}
 assert.ok(Math.abs(walker.speed-HORSE.walk)<.1)
 assert.ok(runner.speed>HORSE.gallop*.9&&rz>wz*2)
 for(let i=0;i<60;i++)steer(walker,1,0,1/30,false)
 assert.ok(Math.abs(walker.a-Math.PI/2)<.05)
})

test('penned horses wander inside their pen and stop where they are told no', () => {
 const pen={x:10,z:-5,hx:9,hz:6},random=rng(7)
 const herd=newHerd([[10,-5,pen],[12,-4,pen]],random)
 const ok=(x,z)=>Math.abs(x-pen.x)<pen.hx-1&&Math.abs(z-pen.z)<pen.hz-1
 for(let i=0;i<3000;i++)for(const h of herd){roam(h,1/30,random,ok);assert.ok(ok(h.x,h.z))}
 assert.ok(herd.some(h=>Math.hypot(h.x-10,h.z+5)>2),'they move about')
 const loose=newHerd([[0,0]],random)[0]
 for(let i=0;i<300;i++)roam(loose,1/30,random,()=>true)
 assert.deepEqual([loose.x,loose.z],[0,0])
})

test('a horse is mounted only within reach and never twice', () => {
 const herd=newHerd([[0,0],[5,0]],rng(3))
 assert.equal(nearest(herd,1,0),herd[0])
 herd[0].rider=true
 assert.equal(nearest(herd,1,0),null)
 assert.equal(nearest(herd,4,0),herd[1])
 assert.equal(footprint(herd[1]).length,7)
})
