import assert from 'node:assert/strict'
import test from 'node:test'
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {PRAYERS,PRAYER_LENGTH,praying,sparring}=await import('../src/townlife.js')

test('five prayers a day, each a short while, none overlapping', () => {
 assert.equal(PRAYERS.length,5)
 for(const [name,at] of PRAYERS){assert.equal(praying(at+.1)[0],name);assert.equal(praying(at+PRAYER_LENGTH+.01),null)}
 for(let i=1;i<PRAYERS.length;i++)assert.ok(PRAYERS[i][1]>PRAYERS[i-1][1]+PRAYER_LENGTH)
 assert.equal(praying(10),null)
})

test('silat is practised in the cool of the morning and late afternoon', () => {
 assert.ok(sparring(8)&&sparring(17))
 assert.ok(!sparring(12)&&!sparring(22))
})
