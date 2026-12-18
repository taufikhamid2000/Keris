import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
const C=await import('../src/controls.js')
const page=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8')
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')

test('the controller is the standard: all 18 DualSense buttons do something', () => {
 assert.equal(C.PAD.length,18)
 assert.equal(new Set(C.PAD).size,18)
 assert.equal(C.GLYPHS.ps.length,18)
 assert.equal(C.button('jump',''),'✕')
 assert.equal(C.button('jump','Xbox Wireless Controller'),'A')
 for(const a of C.PAD){
  const wired=a==='pause'?main.includes("hit('pause')"):a==='run'?main.includes("PAD.indexOf('run')"):main.includes(`act('${a}')`)
  assert.ok(wired,a+' is not handled for the controller')
 }
})

test('every controller action has a keyboard key and a touch control', () => {
 for(const a of C.PAD){
  const A=C.ACTIONS[a]
  assert.ok(A?.keys.length,a)
  for(const k of A.keys)assert.ok(main.includes(`'${k}'`),a+': key '+k+' is not handled')
  assert.ok(page.includes(`id="${A.touch}"`),a+': no touch control '+A.touch)
  assert.ok(C.TOUCH_LABEL[A.touch],a)
 }
})
