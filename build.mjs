import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'
const result = await build({entryPoints:['src/main.js'],write:false,bundle:true,minify:true,format:'iife',target:'es2020'})
const license=await readFile('THREE-LICENSE.txt','utf8')
const html = (await readFile('src/shell.html','utf8')).replace('<!--bundle-->',()=>'<script>'+result.outputFiles[0].text+'</script>\n<!--\n'+license+'\n-->')
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html)
console.log(Math.round(html.length/1024)+' KB')
