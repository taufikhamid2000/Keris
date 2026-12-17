import assert from 'node:assert/strict'
import test from 'node:test'

// Stand-ins for the browser: a blank 2D canvas for textiles and a recording audio context.
const notes=[]
function node(extra={}){
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}})
 return {connect(){},disconnect(){},start(){},stop(){},gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),...extra}
}
class FakeAudio{
 constructor(){this.currentTime=0;this.sampleRate=8000;this.state='running';this.destination=node()}
 createGain(){return node()}
 createStereoPanner(){return node()}
 createBiquadFilter(){return node()}
 createBufferSource(){return node()}
 createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
 createOscillator(){
  const o=node();o.frequency.setValueAtTime=f=>notes.push(f);return o
 }
 resume(){return Promise.resolve()}
}
globalThis.window={AudioContext:FakeAudio};globalThis.AudioContext=FakeAudio
globalThis.document={hidden:false,addEventListener(){},createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>
 k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})})}
globalThis.setTimeout=()=>0

const T=await import('three')
const {LOCK,IMPACT,FINISH,newVolley}=await import('../src/volley.js')
const {drift,swamp,raidProps}=await import('../src/raid-props.js')
const {createEffects}=await import('../src/raid-fx.js')
const {sound,raidSound}=await import('../src/sound.js')

const BERTH=[4.38,3.18],SURFACE=-1.05
const state=(seconds,boat=null,orders=null)=>({...newVolley(),seconds,boat,orders})

test('the freed sampan drifts away and slows', () => {
 assert.deepEqual([drift(0).dx,drift(0).dz,drift(0).turn],[0,0,-0])
 let last=0
 for(let c=.5;c<30;c+=.5){
  const d=Math.hypot(drift(c).dx,drift(c).dz)
  assert.ok(d>last);last=d
 }
 assert.ok(drift(10).speed<drift(1).speed)
})

test('even the last possible cut clears the third shot', () => {
 const cut=LOCK-1e-6
 const {dx,dz}=drift(IMPACT-cut)
 assert.ok(Math.hypot(dx,dz)>5,'sampan is '+Math.hypot(dx,dz).toFixed(2)+' m from the berth at impact')
})

test('a moored sampan is swamped and listing but stays afloat', () => {
 assert.deepEqual(swamp(0),{drop:0,roll:0,pitch:-0})
 const end=swamp(FINISH-IMPACT+30)
 assert.ok(end.drop>.4&&end.drop<.6)
 assert.ok(end.roll>.3&&end.roll<.5)
})

const parent=new T.Group()
const effects=createEffects(parent)
const meshes=parent.children.length
const debris=parent.children.find(o=>o.isInstancedMesh&&o.geometry.type==='BoxGeometry')
const wake=parent.children.find(o=>o.isInstancedMesh&&o.geometry.type==='CircleGeometry')
const m=new T.Matrix4(),p=new T.Vector3()
const positions=mesh=>Array.from({length:mesh.count},(_,i)=>(mesh.getMatrixAt(i,m),p.setFromMatrixPosition(m).toArray()))

test('wreckage stays by the hull and floats once it lands', () => {
 for(let a=0;a<=12;a+=.25){
  effects(state(IMPACT+a))
  assert.equal(debris.count,26)
  for(const [x,y,z] of positions(debris)){
   assert.ok(Math.hypot(x-BERTH[0],z-BERTH[1])<=2.71,'piece strays at '+a)
   assert.ok(y>=SURFACE-.01,'piece sinks at '+a)
  }
 }
 effects(state(IMPACT+8))
 assert.ok(positions(debris).every(([,y])=>Math.abs(y-SURFACE)<.08),'all afloat after 8 s')
 effects(state(IMPACT-.01));assert.equal(debris.count,0)
})

test('no wreckage at a vacated berth; the wake follows the boat and fades', () => {
 effects(state(IMPACT+2,LOCK-1));assert.equal(debris.count,0)
 effects(state(2.5,2));assert.ok(wake.count>0)
 const marks=positions(wake)
 for(const [x,,z] of marks)assert.ok(x>=BERTH[0]-1&&z>=BERTH[1]-1,'behind the boat, not ahead of the berth')
 effects(state(2+30,2));assert.equal(wake.count,0,'gone once the boat has slowed and the marks aged')
 effects(state(10));assert.equal(wake.count,0)
})

test('effects reuse their buffers and repeat exactly', () => {
 effects(state(IMPACT+3));const a=positions(debris)
 effects(state(5,3));effects(state(IMPACT+3))
 assert.deepEqual(positions(debris),a)
 assert.equal(parent.children.length,meshes)
})

test('props show the loose end after a cut and keep a moored boat afloat', () => {
 const sampan=new T.Group();sampan.position.set(BERTH[0],-1.34,BERTH[1])
 const camera=new T.PerspectiveCamera()
 const {update,root}=raidProps(sampan,camera)
 const parts=root.children.length
 const visible=()=>root.children.map(c=>c.visible)
 update(state(3,2))
 const cut=visible()
 sampan.position.y=-1.34;update(state(IMPACT+10))
 const moored=visible()
 assert.notDeepEqual(cut,moored,'cord and loose end swap')
 assert.ok(sampan.position.y>-1.34-.6&&sampan.position.y<-1.34-.4)
 assert.equal(root.children.length,parts)
 update(null);assert.equal(root.visible,false)
})

test('the quay knock is lower and duller than the boat knock; the default is unchanged', () => {
 sound(true)
 notes.length=0;raidSound('knock');const boat=[...notes]
 notes.length=0;raidSound('knock','quay');const quay=[...notes]
 assert.deepEqual(boat,[329,611])
 assert.ok(Math.max(...quay)<Math.min(...boat))
})

test('lower quality draws fewer particles from the same set, and wreckage stays whole', () => {
 const fogMesh=parent.children.find(o=>o.material?.isShaderMaterial&&o.renderOrder===4)
 const count=(seconds,detail)=>{effects.setDetail(detail);effects(state(seconds));return [fogMesh.geometry.instanceCount,debris.count]}
 for(const t of [1.6,8,IMPACT+1]){
  const [full,pieces]=count(t,1),[light,lightPieces]=count(t,.38)
  assert.ok(light<full*.5,t+': '+light+' of '+full)
  assert.equal(lightPieces,pieces)
 }
 effects.setDetail(1)
})
