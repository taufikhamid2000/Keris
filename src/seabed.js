import * as T from 'three'
import {scene,time} from './craft.js'
import {hulk} from './boats.js'
import {solid} from './body.js'

export const WRECKS=[
  {id:'jong',x:28,z:-62,a:.6,tilt:.32,pitis:30,item:'tembikar'},
  {id:'ghali',x:22,z:74,a:-.9,tilt:-.4,pitis:25,item:'emas'},
  {id:'pinas',x:2,z:-152,a:2.1,tilt:.25,pitis:40,item:'kain'}
]
export const CHEST={reach:2.4}
const LOOKS=[[0x9fb4c2,0x3b5a78,1],[0xe8c64a,0x8a6a2a,.9],[0xc8423a,0x7a2420,1.4],[0x8a6a4a,0x4a3a2a,1.7],[0xd8dee2,0x5a6a74,.8]]

function fishShape(){
  const P=[],add=(...v)=>P.push(...v)
  const ring=(z,rx,ry)=>[[rx,0,z],[0,ry,z],[-rx,0,z],[0,-ry,z]]
  const nose=[0,0,.2],a=ring(.09,.045,.075),b=ring(-.07,.035,.06),tail=[0,0,-.16]
  for(let i=0;i<4;i++){const j=(i+1)%4;add(...nose,...a[i],...a[j]);add(...a[i],...b[i],...b[j]);add(...a[i],...b[j],...a[j]);add(...b[i],...tail,...b[j])}
  add(0,0,-.14, 0,.09,-.27, 0,0,-.2);add(0,0,-.14, 0,0,-.2, 0,-.09,-.27);add(0,0,-.2, 0,.09,-.27, 0,-.09,-.27)
  add(0,.07,.06, 0,.13,-.02, 0,.06,-.06)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals()
  return g
}
function wiggle(material){
  material.onBeforeCompile=shader=>{
    shader.uniforms.swimClock=time
    shader.vertexShader='uniform float swimClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 at=instanceMatrix[3];
      float back=max(0.,-position.z);
      transformed.x+=sin(swimClock*11.+at.x*3.1+at.z*2.3)*back*back*1.6;`)
  }
  return material
}

function sway(material){
  material.onBeforeCompile=shader=>{
    shader.uniforms.swayClock=time
    shader.vertexShader='uniform float swayClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 root=instanceMatrix[3];
      float k=position.y*position.y;
      transformed.x+=sin(swayClock*1.3+root.x*.7+root.z*.45)*k*.2;
      transformed.z+=cos(swayClock*1.05+root.x*.35)*k*.14;`)
  }
  return material
}

export function createSeabed({ground,sea,surface,random,SEA,NORTH,SOUTH}){
  const root=new T.Group();root.visible=false;scene.add(root)
  const z0=NORTH-3,z1=SOUTH+3,far=new T.PlaneGeometry(156-SEA,z1-z0,Math.round((156-SEA)/1.4),Math.round((z1-z0)/1.4)).rotateX(-Math.PI/2).translate((SEA+156)/2,0,(z0+z1)/2),fp=far.attributes.position
  for(let i=0;i<fp.count;i++)fp.setY(i,ground(fp.getX(i),fp.getZ(i)))
  far.computeVertexNormals()
  const tint=[],sand=new T.Color('#8a7350')
  for(let i=0;i<fp.count;i++){const x=fp.getX(i),z=fp.getZ(i),n=.022*Math.sin(x*.37+z*.23)+.021*Math.cos(x*.21-z*.41)+.014*Math.sin(x*1.22+z)*Math.sin(z*.9);tint.push(sand.r+n,sand.g+n,sand.b+n*.6)}
  far.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  const floorMesh=new T.Mesh(far,new T.MeshLambertMaterial({vertexColors:true}));floorMesh.receiveShadow=true
  root.add(floorMesh)
  const spots=[]
  for(let i=0;i<900&&spots.length<240;i++){
    const x=-60+random()*104,z=-165+random()*330,g=ground(x,z)
    if(g<-9.6||g>-1.9||!sea(x,z))continue
    spots.push([x,z])
  }
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3(),c=new T.Color()
  const blades=[]
  for(const [x,z] of spots){
    const n=7+Math.floor(random()*8)
    for(let k=0;k<n;k++){
      const bx=x+(random()-.5)*2.6,bz=z+(random()-.5)*2.6
      if(ground(bx,bz)>-1.7)continue
      blades.push([bx,ground(bx,bz)-.05,bz,.6+random()*1.5,random()*Math.PI,random()])
    }
  }
  const weed=new T.InstancedMesh(new T.PlaneGeometry(.085,1,1,6).translate(0,.5,0),sway(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9})),blades.length)
  blades.forEach(([x,y,z,h,a,hue],i)=>{
    m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,a,0)),sc.set(1,h,1));weed.setMatrixAt(i,m)
    weed.setColorAt(i,c.setHSL(.13+.17*hue,.5,.14+.1*hue))
  })
  root.add(weed)

  const stones=[]
  for(const [x,z] of spots)for(let k=0;k<3;k++){
    const sx=x+(random()-.5)*5,sz=z+(random()-.5)*5
    if(sea(sx,sz))stones.push([sx,ground(sx,sz),sz,.2+random()*.6,random()])
  }
  const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1,flatShading:true}),stones.length)
  stones.forEach(([x,y,z,r,kind],i)=>{
    m.compose(v.set(x,y,z),q.setFromEuler(e.set(kind*3,kind*7,0)),sc.set(r*1.3,r*(kind>.75?1.4:.6),r));rocks.setMatrixAt(i,m)
    rocks.setColorAt(i,kind>.75?c.setHSL(.02+.08*((kind*13)%1),.55,.45):c.setHSL(.08,.12,.2+.08*kind))
  })
  root.add(rocks)

  const wrecks=WRECKS.map(w=>{
    const y=ground(w.x,w.z)
    const g=hulk(w.x,y-1.4,w.z,w.a,w.tilt);root.add(g)
    g.updateMatrixWorld(true)
    for(let lx=-7;lx<=7;lx++){
      const half=2*Math.sqrt(Math.max(0,1-(lx/8.2)**2))
      for(let lz=-half+.5;lz<=half-.4;lz+=1){
        const p=g.localToWorld(new T.Vector3(lx,2.35+(lx<=-3&&lx>=-6?1.3:0),lz))
        solid(p.x-.55,p.z-.55,p.x+.55,p.z+.55,ground(p.x,p.z)-.5,p.y)
      }
    }
    const chest=new T.Group(),wood=new T.MeshStandardMaterial({color:0x5a3a22}),band=new T.MeshStandardMaterial({color:0xc8a040,metalness:.6,roughness:.4})
    const box=new T.Mesh(new T.BoxGeometry(.7,.4,.45),wood);box.position.y=.2
    const lid=new T.Group(),top=new T.Mesh(new T.BoxGeometry(.72,.14,.47),wood);top.position.set(0,.07,.23);lid.add(top);lid.position.set(0,.4,-.23)
    const strap=new T.Mesh(new T.BoxGeometry(.06,.42,.48),band);strap.position.y=.21
    chest.add(box,lid,strap)
    const side=w.tilt>0?-1:1,cx=w.x+Math.sin(w.a)*3.6*side+Math.cos(w.a)*1.5,cz=w.z+Math.cos(w.a)*3.6*side-Math.sin(w.a)*1.5,cy=ground(cx,cz)
    chest.position.set(cx,cy,cz);chest.rotation.y=w.a+.4;root.add(chest)
    return {...w,chest,lid,x:cx,y:cy,z:cz}
  })

  const SCHOOL=9,schools=[]
  for(let i=0;i<26;i++){
    const [x,z]=i<WRECKS.length*2?[WRECKS[i%WRECKS.length].x+3,WRECKS[i%WRECKS.length].z-2]:spots[Math.floor(random()*spots.length)]??[30,0]
    schools.push({x,z,y:(ground(x,z)+surface)/2,r:1.5+random()*2.5,w:(.25+random()*.35)*(random()<.5?-1:1),p:random()*6,hue:random(),flee:0,fx:0,fz:0})
  }
  const fish=new T.InstancedMesh(fishShape(),wiggle(new T.MeshStandardMaterial({roughness:.45,metalness:.25,side:T.DoubleSide,flatShading:true,emissive:0x16282c})),schools.length*SCHOOL)
  schools.forEach((s,i)=>{
    const [top,,size]=LOOKS[Math.floor(s.hue*LOOKS.length)]
    s.size=size*(.8+.4*((i*.37)%1))
    for(let k=0;k<SCHOOL;k++)fish.setColorAt(i*SCHOOL+k,c.setHex(top).multiplyScalar(.85+.15*((k*7)%3)))
  })
  root.add(fish)

  function step(dt,player,show){
    root.visible=show
    if(!show)return
    schools.forEach((s,i)=>{
      const d=player?Math.hypot(player.x-s.x,player.z-s.z):99
      if(d<3.5&&!s.flee){s.flee=2.5;const l=d||1;s.fx=(s.x-player.x)/l;s.fz=(s.z-player.z)/l}
      if(s.flee>0){s.flee-=dt;const nx=s.x+s.fx*3*dt,nz=s.z+s.fz*3*dt;if(sea(nx,nz)&&ground(nx,nz)<surface-1){s.x=nx;s.z=nz}if(s.flee<=0)s.flee=0}
      s.p+=dt*s.w*(s.flee>0?3:1)
      const floor=ground(s.x,s.z)
      for(let k=0;k<SCHOOL;k++){
        const a=s.p+k*.55,r=s.r*(.6+.4*Math.sin(k*1.7)),x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r
        const y=Math.min(surface-.5,Math.max(floor+.4,s.y+.4*Math.sin(k*2.1+time.value)))
        const head=Math.atan2(-Math.sin(a)*Math.sign(s.w),Math.cos(a)*Math.sign(s.w))
        m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,head,0)),sc.setScalar(s.size));fish.setMatrixAt(i*SCHOOL+k,m)
      }
    })
    fish.instanceMatrix.needsUpdate=true
  }
  function chestNear(x,y,z,opened){
    return wrecks.find(w=>!opened.includes(w.id)&&Math.hypot(w.x-x,w.z-z)<CHEST.reach&&Math.abs(w.y+.3-y)<2.6)??null
  }
  function open(w){w.lid.rotation.x=-1.9}
  function shut(opened){for(const w of wrecks)w.lid.rotation.x=opened.includes(w.id)?-1.9:0}
  return {step,chestNear,open,shut,wrecks,schools,count:blades.length}
}
