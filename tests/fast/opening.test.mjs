import assert from 'node:assert/strict'
import test from 'node:test'
import {field} from './field.mjs'
const {loadToday} = await import('../../jetty/src/today.js')
const {advance, startOpening} = await import('../../jetty/src/opening.js')
const {MS} = await import('../../jetty/src/words.js')
const {air} = await import('../../jetty/src/hours.js')

async function setup() {
  const teacher = {x:-24, z:-55}, law = {nav:{}, level:0}
  const f = await field(loadToday, {also:[{fight:{teacher:{b:teacher}}}, law]})
  f.tick()
  const lines = [], folk = {list:[{who:'dara', x:0,z:2}], hail:(_,s)=>lines.push(s)}
  const next = () => advance(f.p, folk, s=>lines.push(s), 12)
  const reload = () => f.part.recall(JSON.parse(JSON.stringify(f.part.keep())))
  return {...f, law, teacher, lines, next, reload}
}

test('opening checkpoints survive reload, detours and a day change', async () => {
  const {p,part,world,lines,next,reload,teacher} = await setup()
  part.recall({})
  next()
  assert.equal(part.today.goal,null)
  world.opening = startOpening()
  assert.deepEqual(part.today.goal,[-24,-55])
  for(let i=0;i<5;i++) {
    next()
    reload()
    assert.equal(world.opening.line,i+1)
  }
  p.done('fish')
  part.recall({...part.keep(), today:{day:2,done:[],fresh:false}})
  p.done('spar')
  reload()
  next()
  assert.equal(lines.length,5)
  Object.assign(p,teacher)
  next()
  reload()
  next()
  reload()
  next()
  assert.equal(lines.length,7)
  for(const line of lines) assert.ok(MS[line],line)
  assert.deepEqual(part.today.goal,[-14.2,-43])
  part.recall({today:{day:4,done:[],fresh:false}})
  assert.equal(part.today.goal,null)
})

test('interruptions suspend progress and other holders cannot complete the bout',async()=>{
  const {p,world,part,law,next,lines} = await setup()
  world.opening=startOpening()
  world.holder='wan'
  p.done('spar')
  assert.equal(world.opening.sparred,false)
  assert.equal(part.today.goal,null)
  next()
  world.holder=null
  for(const name of ['fight','caught']) {p.mode={name};next()}
  p.mode=null
  law.prison={jailed:true}
  next()
  law.prison.jailed=false
  law.level=1
  next()
  assert.equal(lines.length,0)
  law.level=0
  p.done('spar')
  next()
  assert.equal(world.opening.sparred,true)
  assert.equal(lines.length,1)
})

test('the raga marker waits for daylight',async()=>{
  const {part}=await setup()
  part.recall({today:{day:1,done:[],pick:'raga'}})
  const was=air.name
  try {
    air.name='night'
    assert.equal(part.today.goal,undefined)
    air.name='day'
    assert.ok(part.today.goal)
  } finally {air.name=was}
})

test('a real defeat continues the opening without a new skill',async()=>{
  const {loadFight}=await import('../../jetty/src/fight.js')
  const {seed}=await import('./field.mjs')
  seed(1)
  const law={guards:[],level:0,hunted:false,nav:()=>({stand:(x,z,y)=>y,straight:()=>true})}
  const f=await field(loadFight,{x:-24.3,z:-54,also:[law]})
  await f.loaded(()=>f.part.fight.ready)
  f.tick()
  const tasks=await loadToday({world:f.world})
  f.p.parts.push(tasks)
  tasks.update(f.p,f.cam,0)
  f.world.opening=startOpening()
  f.p.offer.go()
  const buttons=[...document.querySelectorAll('#moves button')]
  buttons.find(b=>b.firstElementChild.textContent==='Counter').click()
  assert.ok(f.tick(60,()=>{f.p.health=Math.min(f.p.health,.2);return !f.part.fight.teacher.f}))
  assert.equal(f.world.opening.sparred,true)
  assert.deepEqual([...f.part.fight.moves],[])
})

test('the first safe frame persists progress, including a result during a fight',async()=>{
  const {keeper,saved}=await import('../../jetty/src/save.js')
  const {p,world,next,part}=await setup()
  localStorage.clear()
  const k=keeper({hero:p,world})
  world.opening=startOpening()
  k.step(.01)
  assert.equal(saved().more.opening.line,0)
  next()
  k.step(.01)
  p.mode={name:'fight'}
  p.done('spar')
  k.step(.01)
  assert.equal(saved().more.opening.sparred,false)
  p.mode=null
  k.step(.01)
  const s=saved()
  assert.equal(s.more.opening.sparred,true)
  world.opening=null
  k.restore(s)
  assert.equal(world.opening.line,1)
  assert.equal(world.opening.sparred,true)
  assert.ok(part.today.done.has('spar'))
})
