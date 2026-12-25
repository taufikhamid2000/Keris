import {readdirSync,statSync} from 'node:fs'
import {SACKS,sack} from './src/kit.js'
const dir=new URL('./assets/v1/',import.meta.url),soon=['.gz','.gltf','.json']
const rank=f=>f.startsWith('hdri/')?0:soon.some(e=>f.endsWith(e))?1:2
const files=()=>readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>statSync(new URL(f,dir)).isFile())
 .sort((a,b)=>rank(a)-rank(b)||(a<b?-1:1)).map(f=>[f,statSync(new URL(f,dir)).size])
const settled=()=>SACKS.map(a=>Buffer.from(sack(...a).attributes.position.array.buffer).toString('base64'))
export const ready=()=>({FILES:JSON.stringify(files()),SETTLED:JSON.stringify(settled())})
