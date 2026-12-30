import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,readdirSync,statSync} from 'node:fs'

const root=new URL('../',import.meta.url)
const read=p=>readFileSync(new URL(p,root),'utf8')
const files=dir=>readdirSync(new URL(dir,root),{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>statSync(new URL(dir+f,root)).isFile())

test('the main page is the jetty and the market keeps its own page', () => {
  assert.match(read('dist/index.html'),/<script type="module">/)
  assert.match(read('dist/index.html'),/href="market\/"/)
  assert.match(read('dist/market/index.html'),/<script>/)
  assert.match(read('dist/_headers'),/\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable/)
})

test('every model and surface the jetty names is there', () => {
  const scene=read('jetty/src/scene.js'),have=new Set(files('jetty/assets/v1/'))
  const ids=scene.match(/const ids = \[([^\]]+)\]/)[1].match(/[a-zA-Z_0-9]+/g)
  for(const id of ids){
    const gltf=JSON.parse(read(`jetty/assets/v1/models/${id}/${id}.gltf`))
    assert.ok(have.has(`models/${id}/${id}.bin.gz`),id)
    for(const {uri} of gltf.images)assert.ok(have.has(`models/${id}/${uri}`),`${id} ${uri}`)
  }
  for(const [,id] of scene.matchAll(/pbr\("([a-z_0-9]+)"\)/g))for(const map of ['Diffuse','nor_gl','arm'])assert.ok(have.has(`textures/${id}/${map}.webp`),`${id} ${map}`)
})

test('the hero and the licence for his movements ship with the page', () => {
  const have=new Set(files('jetty/assets/v1/hero/'))
  for(const f of ['hero.glb.gz','pose.json','moves.json','cloth_color.webp','cloth_normal.webp','cloth_orm.webp','skin_color.webp','skin_normal.webp','skin_orm.webp','eye.webp','brow.webp'])assert.ok(have.has(f),f)
  const people=new Set(files('jetty/assets/v1/people/'))
  const spots=[...read('jetty/src/folk.js').matchAll(/\["([a-z]+)", -?[\d.]+, -?[\d.]+/g)].map(m=>m[1]),lines=JSON.parse(read('jetty/assets/v1/people/lines.json'))
  assert.equal(spots.length,5)
  for(const who of spots){
    for(const f of ['hero.glb.gz','pose.json','moves.json','cloth_color.webp','cloth_normal.webp','cloth_orm.webp'])assert.ok(people.has(who+'/'+f),who+' '+f)
    for(const said of [lines[who].name,...lines[who].lines])assert.ok(said.length===2&&said.every(s=>s.trim()),who)
  }
  assert.ok(read('dist/index.html').includes(read('jetty/MOVES-LICENSE.txt').trim()))
})

test('jetty files stay small enough for any free static host', () => {
  const sizes=files('jetty/assets/').map(f=>[f,statSync(new URL('jetty/assets/'+f,root)).size])
  for(const [f,size] of sizes)assert.ok(size<25*1024*1024,f)
  const total=sizes.reduce((a,[,size])=>a+size,0)/1e6
  assert.ok(total<45,`${total.toFixed(1)} MB`)
})

test('every line on the jetty page has a Malay version', () => {
  const words=read('jetty/src/words.js'),page=read('jetty/index.html')
  const lines=[...page.matchAll(/data-say>([^<]+)</g)].map(m=>m[1].trim())
  assert.ok(lines.length>4)
  for(const line of lines)assert.ok(words.includes(`'${line}': '`),line)
  for(const f of ['main.js','start.js','menu.js','hints.js','peta.js'])for(const [,line] of read('jetty/src/'+f).matchAll(/say\(["']([^"']+)["']\)/g))assert.ok(words.includes(`'${line}': '`),line)
})

test('jetty source files carry no comments', () => {
  const found=[]
  for(const f of files('jetty/src/'))read('jetty/src/'+f).split('\n').forEach((line,i)=>{if(/(^|[^:])\/\/|\/\*/.test(line))found.push(`${f}:${i+1} ${line.trim()}`)})
  assert.deepEqual(found,[])
})
