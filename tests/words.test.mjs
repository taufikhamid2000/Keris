import assert from 'node:assert/strict'
import test from 'node:test'
import {literals,page} from './words.scan.mjs'
const W=await import('../src/words.js')

test('every English line the player can see has a Malay version', () => {
 const missing=[...literals(),...page()].filter(s=>!(s in W.MS))
 assert.deepEqual(missing,[])
})

test('Malay lines keep the same placeholders as the English', () => {
 for(const [en,ms] of Object.entries(W.MS)){
  const holes=s=>(s.match(/\{\w+\}/g)??[]).sort().join()
  assert.equal(holes(ms),holes(en),en)
 }
})

test('t switches language, fills placeholders and falls back to English', () => {
 W.setLang('en')
 assert.equal(W.t('You have {n}.',{n:3}),'You have 3.')
 W.setLang('ms')
 assert.equal(W.getLang(),'ms')
 assert.equal(W.t('You have {n}.',{n:3}),'Anda ada 3.')
 assert.equal(W.t('Not a known line'),'Not a known line')
 W.setLang('en')
})
