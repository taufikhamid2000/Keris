import assert from 'node:assert/strict'
import test from 'node:test'
const T=await import('../src/tools.js')
const K=await import('../src/kenalan.js')
const D=await import('../src/dagang.js')

test('the tool belt cycles stone, pepper, torch', () => {
 assert.equal(T.nextTool('batu'),'lada')
 assert.equal(T.nextTool('lada'),'obor')
 assert.equal(T.nextTool('obor'),'batu')
})

test('pepper blinds soldiers close by and no one further off', () => {
 const g=(x,z)=>({x,z,down:false,stagger:0,meter:.8,atk:{phase:'windup'}})
 const near=g(2,0),far=g(9,0),down={...g(1,0),down:true}
 assert.equal(T.blind([near,far,down],0,0),1)
 assert.equal(near.blind,T.PEPPER.blind)
 assert.equal(near.atk.phase,'idle')
 assert.equal(near.meter,0)
 assert.equal(far.blind,undefined)
})

test('running wears you out, and you must catch your breath before running again', () => {
 const w=T.newWind()
 let t=0
 while(T.breathe(w,.1,true,true))t+=.1
 assert.ok(t>5&&t<T.WIND.you.max+.2)
 assert.ok(w.spent)
 assert.equal(T.breathe(w,.1,true,true),false)
 for(let i=0;i<30;i++)T.breathe(w,.1,false,false)
 assert.ok(!w.spent)
 const h=T.newWind('horse')
 assert.ok(h.v>w.v)
})

test('a thrown torch burns out and lights the ground around it', () => {
 let fire=[{x:0,z:0,y:0,t:1}]
 assert.ok(T.burning(fire,3,0))
 assert.ok(!T.burning(fire,T.TORCH.lit+1,0))
 fire=T.burn(fire,1.1)
 assert.equal(fire.length,0)
})

test('a called horse heads for you and stops alongside', () => {
 const h={x:0,z:0}
 const far=T.approach(h,30,0)
 assert.ok(far.run)
 assert.ok(far.dx>.99)
 assert.ok(!T.approach(h,5,0).run)
 assert.equal(T.approach(h,2,0),null)
})

test('the spice seller sells pepper and the smith sells torches, up to what you can carry', () => {
 const log=K.newLog()
 assert.equal(log.bag.lada,2)
 assert.equal(log.bag.obor,2)
 assert.equal(K.dialogue(log,'rempah').end.shop,'rempah')
 assert.equal(D.buy(log,'rempah','lada'),'ok')
 assert.equal(log.bag.lada,3)
 log.bag.lada=T.PEPPER.max
 assert.equal(D.buy(log,'rempah','lada'),'full')
 log.jobs={bilah:2,budin:2,kenduri:3}
 assert.equal(K.dialogue(log,'awang').end?.shop,'awang')
 assert.equal(D.buy(log,'awang','obor'),'ok')
})
