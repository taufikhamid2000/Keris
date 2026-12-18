import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {SITES,JETTIES}=await import('../src/buildings.js')
const {onLand,floor,steep,ROUTES,riverZ}=await import('../src/land.js')
const {HOUSES}=await import('../src/kampung.js')

const sites=[SITES.surauPantai,SITES.surauHulu,SITES.ulama,SITES.pandai,SITES.kedai,SITES.makam,SITES.bendahara,SITES.keramat,...SITES.gudang,...SITES.gerai]
const segment=(x,z,[a,b],[c,d])=>{const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a-t*dx,z-b-t*dz)}
const clear=(x,z)=>Math.min(...Object.values(ROUTES).flatMap(r=>r.slice(1).map((p,i)=>segment(x,z,r[i],p))))

test('every building stands on gentle dry ground off the paths and the river', () => {
 for(const [x,z] of sites){
  assert.ok(onLand(x,z),'on land at '+x+','+z)
  assert.ok(steep(x,z)<.5,'gentle at '+x+','+z)
  assert.ok(Math.abs(z-riverZ(x))>9,'clear of the river at '+x)
  assert.ok(clear(x,z)>1.8,'clear of the paths at '+x+','+z)
 }
})

test('buildings keep their distance from the houses and from each other', () => {
 const all=[...sites,...HOUSES.map(h=>[h.x,h.z])]
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)
  assert.ok(Math.hypot(all[i][0]-all[j][0],all[i][1]-all[j][1])>4.4,'crowded at '+all[i]+' and '+all[j])
})

test('jetties are decks you can walk out on, raised over the water', () => {
 for(const j of JETTIES){
  const x=(j.x0+j.x1)/2,z=(j.z0+j.z1)/2
  assert.ok(onLand(x,z))
  assert.equal(floor(x,z),j.y)
 }
})
