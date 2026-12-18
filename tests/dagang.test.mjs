import assert from 'node:assert/strict'
import test from 'node:test'
const D=await import('../src/dagang.js')
const B=await import('../src/boatmen.js')
const {newLog}=await import('../src/kenalan.js')
const {rng}=await import('../src/chickens.js')

test('every shop deals in known goods, and never buys back for more than it sells', () => {
 for(const [id,s] of Object.entries(D.SHOPS)){
  for(const item of [...Object.keys(s.sells),...Object.keys(s.buys)])assert.ok(D.ITEMS[item],id+' '+item)
  for(const [item,p] of Object.entries(s.buys))if(s.sells[item]!=null)assert.ok(p<s.sells[item],id+' '+item)
 }
})

test('you can sell the fish you catch, and a big fish fetches more', () => {
 const log=newLog()
 log.bag.ikan=2;log.bag.ikan_besar=1
 assert.equal(D.sell(log,'dara','ikan'),'ok')
 assert.equal(log.pitis,12)
 assert.equal(D.sell(log,'dara','ikan_besar'),'ok')
 assert.equal(log.pitis,18)
 assert.equal(D.sell(log,'dara','ikan_besar'),'empty')
 assert.equal(D.sell(log,'beras','ikan'),'none')
})

test('goods bought cheap on the water sell for more in town', () => {
 const log={...newLog(),pitis:20}
 assert.equal(D.buy(log,'saudagar','rempah'),'ok')
 assert.equal(D.sell(log,'tembikar','rempah'),'ok')
 assert.equal(log.pitis,24)
})

test('the bag holds so much, and tools only up to the belt', () => {
 const log={...newLog(),pitis:999}
 for(let i=0;i<D.CARRY;i++)assert.equal(D.buy(log,'beras','beras'),'ok')
 assert.equal(D.buy(log,'beras','beras'),'heavy')
 assert.equal(D.buy(log,'awang','obor'),'ok')
 assert.equal(D.buy(log,'fisher','kail'),'ok')
 assert.equal(D.buy(log,'fisher','kail'),'full')
 assert.equal(D.buy(log,'beras','kain'),'none')
 const rows=D.rows(log,'dara')
 assert.deepEqual(rows.map(r=>r.item),['ikan_kering','kail','ikan','ikan_besar'])
 assert.equal(rows.find(r=>r.item==='kail').have,1)
})

test('boatmen paddle on open water, turn from the bank and lie still to trade', () => {
 const random=rng(7),fits=(x,z)=>x>0&&x<200&&Math.abs(z)<100
 let list=[]
 for(let i=0;i<300;i++)list=B.keep(list,.1,{x:100,z:0},3,{fits,random})
 assert.equal(list.length,3)
 assert.ok(list.every(b=>fits(b.x,b.z)&&B.KINDS.includes(b.kind)))
 const b=list[0],moved=[b.x,b.z]
 for(let i=0;i<50;i++)list=B.keep(list,.1,{x:100,z:0},3,{fits,random})
 assert.ok(Math.hypot(b.x-moved[0],b.z-moved[1])>1)
 b.hold=10
 for(let i=0;i<40;i++)list=B.keep(list,.1,{x:100,z:0},3,{fits,random})
 const still=[b.x,b.z]
 for(let i=0;i<10;i++)list=B.keep(list,.1,{x:100,z:0},3,{fits,random})
 assert.ok(Math.hypot(b.x-still[0],b.z-still[1])<.05)
 list=B.keep(list,.1,{x:100,z:0},1,{fits,random})
 assert.ok(list.includes(b),'the one you trade with stays')
})

test('saddlebags take goods off your back, up to what a horse carries', () => {
 const log=newLog()
 log.bag.beras=D.CARRY
 assert.equal(D.buy({...log,pitis:99},'beras','beras'),'heavy')
 assert.equal(D.stow(log,'beras',true),'ok')
 assert.equal(log.bag.beras,D.CARRY-1);assert.equal(log.pelana.beras,1)
 assert.equal(D.stow(log,'kail',true),'empty')
 log.bag.kail=1;assert.equal(D.stow(log,'kail',true),'full')
 log.bag.beras=D.SADDLE+5
 for(let i=0;i<D.SADDLE+5;i++)D.stow(log,'beras',true)
 assert.equal(D.load(log.pelana),D.SADDLE)
 assert.equal(D.stow(log,'beras',false),'ok')
 assert.ok(D.packed(log).includes('beras'))
})
