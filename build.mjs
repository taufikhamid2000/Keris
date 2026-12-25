import {readFile,writeFile,mkdir,cp,rm} from 'node:fs/promises'
import {ready} from './jetty/ready.mjs'
import {dirname} from 'node:path'
import {build} from 'esbuild'
const license=await readFile('THREE-LICENSE.txt','utf8'),moves=await readFile('jetty/MOVES-LICENSE.txt','utf8')
async function page({entry,shell,out,format,target,tag,define,also=''}){
 const result=await build({entryPoints:[entry],write:false,bundle:true,minify:true,format,target,define})
 const html=(await readFile(shell,'utf8')).replace('<!--bundle-->',()=>tag+result.outputFiles[0].text+'</script>\n<!--\n'+license+also+'\n-->')
 await mkdir(dirname(out),{recursive:true})
 await writeFile(out,html)
 console.log(out+' '+Math.round(html.length/1024)+' KB')
}
await rm('dist',{recursive:true,force:true})
await page({entry:'src/main.js',shell:'src/shell.html',out:'dist/market/index.html',format:'iife',target:'es2020',tag:'<script>'})
await page({entry:'jetty/src/start.js',shell:'jetty/index.html',out:'dist/index.html',format:'esm',target:'es2022',tag:'<script type="module">',define:ready(),also:'\n'+moves})
await cp('jetty/assets','dist/assets',{recursive:true})
await cp('jetty/share.jpg','dist/share.jpg')
await cp('jetty/_headers','dist/_headers')
