import assert from 'node:assert/strict'
import test from 'node:test'
import {SWIM,newSwim,breathe,swimSpeed,swimFeet} from '../src/swim.js'

test('diving spends breath, running out forces a gasp at the surface, air refills it', () => {
 const s=newSwim()
 for(let t=0;t<3;t+=.1)breathe(s,.1,true)
 assert.ok(s.under&&Math.abs(s.breath-(SWIM.breath-3))<.05)
 for(let t=0;t<SWIM.breath-2;t+=.1)breathe(s,.1,true)
 assert.ok(!s.under&&s.gasp>0)
 breathe(s,.1,true)
 assert.ok(!s.under,'no diving while gasping')
 for(let t=0;t<SWIM.breath/SWIM.refill+.5;t+=.1)breathe(s,.1,false)
 assert.equal(s.breath,SWIM.breath)
})

test('swimmers float with their head out and sink to depth when diving', () => {
 const s=newSwim()
 let feet=0
 for(let t=0;t<2;t+=.05)feet=swimFeet(s,feet,.05)
 assert.equal(feet,SWIM.surface+SWIM.float)
 assert.ok(feet+1.61>SWIM.surface)
 s.under=true
 for(let t=0;t<2;t+=.05)feet=swimFeet(s,feet,.05)
 assert.ok(feet+1.61<SWIM.surface)
 for(let t=0;t<10;t+=.05)feet=swimFeet(s,feet,.05,-7)
 assert.equal(feet,-7,'down to the seabed and no further')
 s.under=false
 for(let t=0;t<10;t+=.05)feet=swimFeet(s,feet,.05,-7)
 assert.equal(feet,SWIM.surface+SWIM.float,'and back up when you let go')
 assert.ok(swimSpeed({under:true},true)<swimSpeed({under:false},true))
})
