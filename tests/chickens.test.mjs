import assert from 'node:assert/strict'
import test from 'node:test'
import {HEN,rng,newFlock,stepFlock,henPose} from '../src/chickens.js'

const open=()=>true
const run=(flock,player,seconds,random,ok=open,heard=[])=>{for(let t=0;t<seconds;t+=1/30)stepFlock(flock,1/30,player,ok,random,h=>heard.push(h))}

test('hens keep near their yard while nobody is about', () => {
 const random=rng(7),flock=newFlock([[0,0],[20,0]],3,random)
 run(flock,null,60,random)
 for(const h of flock)assert.ok(Math.hypot(h.x-h.hx,h.z-h.hz)<HEN.roam+3.1)
 assert.ok(flock.some(h=>h.act==='walk')||flock.some(h=>h.act==='peck'))
})

test('a hen scatters away from someone close, squawks once, then settles', () => {
 const random=rng(3),flock=newFlock([[0,0]],1,random),h=flock[0],heard=[]
 h.x=0;h.z=0
 const player={x:1,z:0}
 run(flock,player,.6,random,open,heard)
 assert.equal(h.act,'run')
 assert.ok(h.x<-1,'ran away from the player')
 assert.equal(heard.length,1)
 run(flock,{x:50,z:50},4,random,open,heard)
 assert.notEqual(h.act,'run')
})

test('hens do not walk where they cannot stand, and replays with the same seed match', () => {
 const play=()=>{const random=rng(11),f=newFlock([[0,0]],4,random);run(f,{x:.5,z:.5},5,random,(x,z)=>x>-2);return f.map(h=>[h.x,h.z])}
 const a=play()
 assert.deepEqual(play(),a)
 for(const [x] of a)assert.ok(x>-2.01)
 assert.ok(henPose({act:'peck',phase:.3}).peck>=0)
 assert.ok(henPose({act:'run',phase:.1}).lean>0)
})
