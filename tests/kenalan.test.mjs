import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const K=await import('../src/kenalan.js')
const D=await import('../src/dagang.js')
const S=await import('../src/street.js')
const {onLand}=await import('../src/land.js')
const {rng}=await import('../src/chickens.js')

const talk=(log,id)=>{const d=K.dialogue(log,id);if(d.apply)K.apply(log,d.apply);if(d.end)K.apply(log,d.end);return d}
const buy=(log,id,item,n)=>{for(let i=0;i<n;i++)assert.equal(D.buy(log,id,item),'ok')}

test('all seven jobs can be finished in order and pay once', () => {
 const log=K.newLog()
 talk(log,'awang');talk(log,'guard');talk(log,'steward')
 assert.ok(K.done(log,'bilah'))
 talk(log,'dara');buy(log,'fisher','kail',1);buy(log,'fisher','ikan',3);talk(log,'dara')
 assert.ok(K.done(log,'ikan'))
 talk(log,'melur')
 assert.ok(K.wanted(log,'tepak'))
 K.apply(log,K.seek(log,...K.FIND.tepak));talk(log,'melur')
 talk(log,'awang');buy(log,'beras','beras',2);talk(log,'budin');talk(log,'awang')
 talk(log,'dara');talk(log,'jusuh');K.apply(log,K.seek(log,...K.FIND.kotak));talk(log,'jusuh')
 talk(log,'melur');talk(log,'rempah');talk(log,'suri')
 talk(log,'awang');talk(log,'dara');talk(log,'melur');talk(log,'awang')
 for(const j of K.JOBS)assert.ok(K.done(log,j.id),j.id)
 assert.equal(log.pitis,K.START_PITIS+K.JOBS.reduce((s,j)=>s+j.pay,0)-5-3*3-2*2)
 assert.equal(K.goal(log),null)
})

test('a job waits for the one before it and for what you carry', () => {
 const log=K.newLog()
 assert.equal(K.offered(log,'awang').id,'bilah')
 talk(log,'dara')
 assert.deepEqual(K.dialogue(log,'dara').lines,[K.JOBS.find(j=>j.id==='ikan').wait])
 assert.equal(log.jobs.ikan,0)
 assert.match(K.goal(log)?.text??'',/You have 0/)
 const poor={...K.newLog(),pitis:1}
 assert.equal(K.dialogue(poor,'fisher').end.kind,'shop')
 assert.equal(D.buy(poor,'fisher','kail'),'poor')
})

test('the named people keep the hours of a day, and sleep at night', () => {
 const log=K.newLog()
 assert.deepEqual(K.whereIs('dara',log,10).at,K.PEOPLE.dara.work)
 assert.deepEqual(K.whereIs('dara',log,19).at,K.PEOPLE.dara.home)
 assert.equal(K.whereIs('dara',log,23),null)
 assert.deepEqual(K.whereIs('jusuh',log,10).at,K.PEOPLE.jusuh.home,'ashore until his job is done')
 for(const [id,p] of Object.entries(K.PEOPLE))for(const at of [p.work,p.home].filter(Boolean))assert.ok(onLand(at[0],at[1]),id)
 for(const [k,[x,z]] of Object.entries(K.FIND))assert.ok(onLand(x,z),k)
})

test('a tired thief can be caught on foot, a fresh one runs away', () => {
 const run=(speed)=>{
  const s={wait:0,ev:S.startThief('rempah')},p={x:S.ESCAPE[0][0]-4,z:S.ESCAPE[0][1]}
  for(let i=0;i<60*30;i++){
   const ev=s.ev;if(!ev)return 'away'
   const d=Math.hypot(ev.x-p.x,ev.z-p.z);p.x+=(ev.x-p.x)/d*speed/30;p.z+=(ev.z-p.z)/d*speed/30
   const r=S.stepStreet(s,1/30,{player:p,day:true,random:rng(1),homes:[],spot:()=>null,ok:()=>true})
   if(r==='caught')return r
  }
  return 'running'
 }
 assert.equal(run(4.3),'caught')
 assert.equal(run(2.3),'away')
})

test('a lost boy follows you home and his mother pays once', () => {
 const s={wait:0,ev:S.startChild([0,0],[80,0])}
 assert.equal(S.settle(s),0)
 assert.equal(s.ev.phase,'follow')
 const p={x:0,z:0};let r=null
 for(let i=0;i<120*30&&r!=='home';i++){p.x=Math.min(80,p.x+1.6/30);r=S.stepStreet(s,1/30,{player:p,day:true,random:rng(1),homes:[],spot:()=>null,ok:()=>true})}
 assert.equal(r,'home')
 assert.equal(S.settle(s),S.STREET.pay.child)
 assert.equal(s.ev,null)
})

test('a stone near the toll lets the trader slip away, and he pays once', () => {
 const s={wait:0,ev:{kind:'toll',phase:'bully',t:0,x:0,z:0}}
 assert.ok(!S.distract(s,30,0),'too far away to notice')
 assert.ok(S.distract(s,4,0))
 assert.equal(S.settle(s),S.STREET.pay.toll)
 assert.equal(S.settle(s),0)
 const late={wait:0,ev:{kind:'toll',phase:'bully',t:0,x:0,z:0}}
 const r=S.stepStreet(late,S.STREET.toll.time+1,{player:{x:0,z:0},day:true,random:rng(1),homes:[],spot:()=>null,ok:()=>true})
 assert.equal(r,'paid');assert.equal(late.ev,null)
})

test('progress survives a save and a reload', async () => {
 const store=new Map()
 globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const {save,load,wipe}=await import('../src/save.js')
 const log=K.newLog();talk(log,'awang')
 save({v:1,log,hour:9.5,stones:2,pos:[1,2,3]})
 const back=load()
 assert.equal(back.hour,9.5);assert.equal(back.log.jobs.bilah,0);assert.deepEqual(back.pos,[1,2,3])
 wipe();assert.equal(load(),null)
 store.set('keris-save-v1','{broken');assert.equal(load(),null)
})
