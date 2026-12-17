import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync, readdirSync} from 'node:fs'

const dir=new URL('../src/',import.meta.url)
const comment=/(^|[^:])\/\/|\/\*/

test('source files carry no comments', () => {
  const found=[]
  for(const name of readdirSync(dir).filter(n=>/\.(js|html)$/.test(n))){
    readFileSync(new URL(name,dir),'utf8').split('\n').forEach((line,i)=>{
      if(comment.test(line))found.push(name+':'+(i+1)+'  '+line.trim())
    })
  }
  assert.deepEqual(found,[],'Comments go stale and excuse workarounds. Delete them and let names, small functions and tests carry the meaning:\n'+found.join('\n'))
})
