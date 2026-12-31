import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {loadFit,mobility,START} from '../../jetty/src/fit.js'
import {quietTime} from '../../jetty/src/jemaah.js'
import {out,F,LV} from '../../jetty/src/mason.js'
import {LENGTH} from '../../jetty/src/devout.js'

test('training offsets mass, old saves keep the roof jump and landing recovers sooner',async()=>{
  const {part,p,tick}=await field(loadFit)
  const legacy={...START.damak,muscle:90,fat:70}
  part.recall({fit:{bodies:{damak:legacy}}})
  tick(.1)
  const b=part.fit.me(), heavy=p.mobility
  assert.equal(b.practice,0)
  assert.ok(heavy.jump>=1 && heavy.pace>=1)
  b.train('climb','strength',1)
  assert.ok(b.practice>0)
  Object.assign(b,{strength:90,practice:90})
  tick(.1)
  assert.ok(p.mobility.pace>heavy.pace && p.mobility.jump>heavy.jump && p.mobility.effort<heavy.effort)
  const land = m=>{
    p.mobility=m
    p.meet(null,{high:2,vx:0,vz:0},0,0)
    return p.action.seconds
  }
  assert.ok(land(heavy)>land(mobility(b)))
  assert.equal(part.keep().fit.bodies.damak.practice,90)
})

for (const name of ['read','pray']) test(name+' trains Focus at the masjid and lets him leave freely',async()=>{
  const [x,z]=out(...name==='read'?[-5,1.2]:[1,2.45])
  const {part,p,tick}=await field(loadFit,{x,z,y:LV+F})
  tick(.1)
  const before=part.fit.mind.focus
  quietTime(p)
  p.offer.go()
  assert.equal(p.mode.name,name)
  tick(.3)
  assert.ok(part.fit.mind.focus>before)
  if(name==='pray'){
    part.fit.mind.focus=10.99
    tick(1)
    assert.ok(part.fit.mind.focus>11)
    assert.ok(![...document.querySelectorAll('#gain')].at(-1).classList.contains('on'))
    p.mode.step(p,{x:0,z:0},LENGTH)
  } else p.mode.step(p,{x:1,z:0},.1)
  assert.equal(p.mode,null)
  tick(.1)
  assert.ok(Number.isFinite(p.hero.bone.pelvis.position.y))
})

import {Motion} from '../../jetty/src/parkour.js'
test('the jetty roof gap is clear over the whole mobility range',()=>{
  for(let i=0;i<=100;i++){
    const m=new Motion({boxes:[],circles:[],floors:[{x0:-6,x1:6,z0:-3,z1:3,y:0}],roofs:[
      {x0:-4.6,x1:-1,z0:-4.5,z1:1.8,h:x=>2.41-(x+1)*1.9/3.6},
      {x0:1.8,x1:4.8,z0:-.6,z1:1.95,h:x=>2.97+(x-1.8)*.5}
    ]})
    Object.assign(m,{x:-1.22,z:.4,feet:2.41+.22*1.9/3.6,heading:Math.PI/2})
    m.mobility=mobility({fat:12,muscle:50,strength:1+i*.9})
    const speed=4.3*m.mobility.pace
    m.advance(1/60,speed/60,0,true,'up')
    for(let t=0;t<120&&m.moves[0]?.name!=='land';t++)m.advance(1/60,speed/60,0,true)
    assert.ok(m.x>=1.8 && m.x<4.8 && m.feet>=2.97 && m.moves[0]?.name==="land" && !m.hits(m.x,m.z),i+' '+JSON.stringify(m.here()))
    for(let t=0;t<5;t++)m.advance(1/60,speed/60,0,true)
    assert.ok(m.footing(m.x,m.z,m.feet))
  }
})
