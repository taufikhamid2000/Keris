import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const G=await import('../src/guards.js')
const {onLand}=await import('../src/land.js')
const {BEATS}=await import('../src/patrols.js')
const {rng}=await import('../src/chickens.js')

test('a guard goes from patrol to suspicious to alert, then searches and gives up', () => {
 let b={state:'patrol',timer:0}
 b=G.stepBrain(b,{meter:.3,sees:true},.1);assert.equal(b.state,'suspicious')
 b=G.stepBrain(b,{meter:1,sees:true},.1);assert.equal(b.state,'alert')
 for(let t=0;t<G.BRAIN.loseSight+.1;t+=.1)b=G.stepBrain(b,{meter:0,sees:false},.1)
 assert.equal(b.state,'search')
 for(let t=0;t<G.BRAIN.searchTime+.1;t+=.1)b=G.stepBrain(b,{meter:0,sees:false},.1)
 assert.equal(b.state,'patrol')
 assert.equal(G.stepBrain({state:'patrol',timer:0},{meter:0,heard:true},.1).state,'suspicious')
})

test('guards see ahead, not behind, and less far at night or when you crouch', () => {
 const g={x:0,z:0,yaw:0}
 assert.ok(G.inView(g,{x:0,z:10},20))
 assert.ok(!G.inView(g,{x:0,z:-10},20))
 assert.ok(!G.inView(g,{x:0,z:10},20,()=>false),'a wall in between hides you')
 assert.ok(G.inView(g,{x:0,z:-1},20),'right beside him he knows')
 assert.ok(G.sightRange({night:true})<G.sightRange({night:false}))
 assert.ok(G.sightRange({night:true,lit:true})>G.sightRange({night:true}))
 assert.ok(G.sightRange({night:false,crouch:true})<G.sightRange({night:false}))
})

test('the meter fills while you are seen and drains when you are not', () => {
 const g=G.newGuard([[0,0],[0,10]],rng(1))
 const opts={range:20,clear:()=>true}
 for(let i=0;i<60;i++)G.sense(g,{x:0,z:6},1/30,opts)
 assert.equal(g.brain.state,'alert')
 const h=G.newGuard([[0,0],[0,10]],rng(1))
 for(let i=0;i<60;i++)G.sense(h,{x:0,z:-6},1/30,opts)
 assert.equal(h.brain.state,'patrol')
})

test('a takedown needs you behind an unaware guard', () => {
 const g=G.newGuard([[0,0]],rng(1))
 assert.ok(G.behind(g,{x:0,z:-1.2}))
 assert.ok(!G.behind(g,{x:0,z:1.2}),'not from the front')
 g.brain={state:'alert',timer:0}
 assert.ok(!G.behind(g,{x:0,z:-1.2}),'not when he is fighting you')
})

test('a guard winds up before he strikes, and a roll or a parry beats it', () => {
 const g=G.newGuard([[0,0]],rng(1));g.atk.cd=0
 let r=null,t=0
 while(!r&&t<3){r=G.swing(g,1/60,1,rng(1));t+=1/60}
 assert.equal(r,'land');assert.ok(t>=G.GUARD_ATK.windup)
 const f=G.newFighter()
 G.startRoll(f);assert.equal(G.struck(f,g),'dodged')
 const p=G.newFighter();G.startParry(p);assert.equal(G.struck(p,g),'parried');assert.ok(g.stagger>0)
 assert.equal(G.hitGuard(p,g),'down','a staggered guard falls to one blow')
 const q=G.newFighter()
 assert.equal(G.struck(q,g),'hit');G.struck(q,g)
 assert.equal(G.struck(q,g),'beaten')
})

test('health comes back after a quiet spell', () => {
 const f=G.newFighter();f.hp=1;f.since=0
 for(let t=0;t<G.REGEN.delay+2*G.REGEN.step+.2;t+=.1)G.tickFighter(f,.1)
 assert.equal(f.hp,G.MAX_HP)
})

test('every patrol beat is on walkable ground', () => {
 for(const b of BEATS)for(const [x,z] of b)assert.ok(onLand(x,z),x+','+z)
})

test('a stone draws an unaware guard to where it lands, but not one already fighting', () => {
 const g=G.newGuard([[0,0]],rng(1))
 assert.ok(G.hear(g,5,5))
 assert.equal(g.brain.state,'suspicious');assert.deepEqual(g.seen,{x:5,z:5})
 assert.ok(!G.hear(G.newGuard([[0,0]],rng(1)),40,0),'too far to hear')
 g.brain={state:'alert',timer:0};assert.ok(!G.hear(g,1,1))
 const p={x:0,y:1.5,z:0},v={x:G.STONE.speed,y:4,z:0}
 let t=0;while(p.y>0){G.flight(p,v,1/60);t+=1/60}
 assert.ok(p.x>8&&p.x<16,'a throw carries about ten metres')
})
