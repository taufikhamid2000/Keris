import {createHash} from 'node:crypto'
import {readFile,readdir,writeFile,mkdir,cp,rm} from 'node:fs/promises'
import {ready} from './jetty/ready.mjs'
import {dirname} from 'node:path'
import {build} from 'esbuild'
const license=await readFile('THREE-LICENSE.txt','utf8'),moves=await readFile('jetty/MOVES-LICENSE.txt','utf8')
const mark=b=>createHash('sha256').update(b).digest('hex').slice(0,8)
async function page({entry,shell,out,format,target,tag,define,also=''}){
 const result=await build({entryPoints:[entry],write:false,bundle:true,minify:true,format,target,define})
 const text=(await readFile(shell,'utf8')).replace('<!--bundle-->',()=>tag+result.outputFiles[0].text+'</script>\n<!--\n'+license+also+'\n-->')
 const id=mark(text),html=text.replace('%BUILD%',()=>id)+'\n<!--keris '+id+'-->\n'
 await mkdir(dirname(out),{recursive:true})
 await writeFile(out,html)
 console.log(out+' '+Math.round(html.length/1024)+' KB')
 return id
}
await rm('dist',{recursive:true,force:true})
const market=await page({entry:'src/main.js',shell:'src/shell.html',out:'dist/market/index.html',format:'iife',target:'es2020',tag:'<script>'})
const listed=ready()
const jetty=await page({entry:'jetty/src/start.js',shell:'jetty/index.html',out:'dist/index.html',format:'esm',target:'es2022',tag:'<script type="module">',define:listed,also:'\n'+moves})
await cp('jetty/assets','dist/assets',{recursive:true})
await cp('jetty/share.jpg','dist/share.jpg')
await cp('jetty/_headers','dist/_headers')
await cp('jetty/app/manifest.webmanifest','dist/manifest.webmanifest')
await cp('jetty/app/icons','dist',{recursive:true})
const icons=(await readdir('jetty/app/icons')).map(f=>['jetty/app/icons/'+f,f])
const saved=[['',jetty],['market/',market],['share.jpg',mark(await readFile('jetty/share.jpg'))],...JSON.parse(listed.FILES).map(([f,,m])=>['assets/v1/'+f,m])]
for(const [f,to] of [['jetty/app/manifest.webmanifest','manifest.webmanifest'],...icons])saved.push([to,mark(await readFile(f))])
for(const d of (await readdir('jetty/assets',{recursive:true,withFileTypes:true})).filter(d=>d.isFile())){
 const f=(d.parentPath+'/'+d.name).replaceAll('\\','/').replace('jetty/','')
 if(!f.startsWith('assets/v1/'))saved.push([f,mark(await readFile('jetty/'+f))])
}
await build({entryPoints:['jetty/app/sw.js'],outfile:'dist/sw.js',minify:true,target:'es2020',define:{SAVED:JSON.stringify(saved)}})
