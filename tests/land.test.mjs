import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
const {ground,onLand,floor,deck,steep,riverZ,HILL,SHRINE,BRIDGE,FORD,WEST,SOUTH,NORTH,ROUTES,SAWAH,PADDOCK}=await import('../src/land.js')
const {HOUSES}=await import('../src/kampung.js')

const walk=(points,step=.25)=>{
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)/step)
  for(let k=0;k<=n;k++){
   const x=a+(c-a)*k/n,z=b+(d-b)*k/n
   assert.ok(onLand(x,z),'blocked at '+x.toFixed(2)+', '+z.toFixed(2))
  }
 }
}
const spread=(cx,cz,w,d)=>{
 const h=[];for(let x=-w/2;x<=w/2;x+=1)for(let z=-d/2;z<=d/2;z+=1)h.push(ground(cx+x,cz+z))
 return Math.max(...h)-Math.min(...h)
}

test('the market and the bay are untouched', () => {
 for(const [x,z] of [[0,9],[1,-10],[12,-4],[4,5],[-15,0],[-23,10]]){
  assert.equal(onLand(x,z),false)
  assert.equal(floor(x,z),0)
 }
})

test('every route is walkable from the gate', () => {
 for(const [name,route] of Object.entries(ROUTES))walk(route),name
 assert.ok(floor(...ROUTES.istana.at(-1))>12,'the istana stair stands high on the hill')
})

test('the river is crossed only by the two bridges', () => {
 for(const x of [-30,-45,-60,-80,-110,-140,-160,-190])assert.equal(onLand(x,riverZ(x)),false,'river at '+x)
 assert.equal(deck(BRIDGE,riverZ(BRIDGE)),.62)
 assert.ok(deck(FORD,riverZ(FORD))>=.62)
})

test('the palace plateau, mosque, paddies and paddock are level', () => {
 assert.ok(spread(HILL[0]+3,HILL[1],14,32)<.3,'istana plateau')
 assert.ok(spread(SHRINE[0]+2.8,SHRINE[1],29,29)<.6,'masjid compound')
 assert.ok(spread((SAWAH.x0+SAWAH.x1)/2,(SAWAH.z0+SAWAH.z1)/2,SAWAH.x1-SAWAH.x0,SAWAH.z1-SAWAH.z0)<.3,'sawah')
 assert.ok(spread(...PADDOCK,18,12)<.3,'paddock')
 assert.ok(ground(...HILL)>14)
})

test('kampung houses stand on dry land away from the river', () => {
 for(const h of HOUSES){
  assert.ok(onLand(h.x,h.z),h.kind+' at '+h.x+','+h.z)
  assert.ok(Math.abs(h.z-riverZ(h.x))>9,'too near the river at '+h.x)
 }
})

test('the edges are not walkable and steep ground is refused', () => {
 assert.equal(onLand(WEST,0),false)
 assert.equal(onLand(-80,SOUTH),false)
 assert.equal(onLand(-80,NORTH),false)
 assert.ok(steep(-45,-11)<.72)
})

test('chart landmarks and wrecks fit the chart and a tap selects the right destination',async()=>{
 const {toMap,location,PLACES,bearing}=await import('../src/map.js')
 const {WRECKS}=await import('../src/seabed.js')
 for(const [label,x,z] of PLACES){
  const [u,v]=toMap(x,z)
  assert.equal(location(u/340,v/340)?.label,label)
 }
 for(const {x,z} of WRECKS){
  const [u,v]=toMap(x,z)
  const pin=location(u/340,v/340)
  assert.ok(pin&&Math.hypot(pin.x-x,pin.z-z)<.01)
 }
 assert.deepEqual(bearing({x:0,z:0},-Math.PI/2,{x:10,z:0}),{angle:0,distance:10})
})

test('the river bed is a channel inland and never raises the sea floor offshore', () => {
 for(const x of [-30,-45,-60,-110,-160,-190])assert.ok(ground(x,riverZ(x))<=-3.4+1e-9,'river bed at '+x)
 for(const x of [0,10,20,30,40,44,60]){
  const z=riverZ(x),beside=Math.min(ground(x,z-20),ground(x,z+20))
  assert.ok(ground(x,z)<=-3.4,'channel at '+x)
  assert.ok(ground(x,z)<=beside+.5,'no ridge along the river line at '+x+': '+ground(x,z).toFixed(2)+' vs '+beside.toFixed(2))
 }
})
