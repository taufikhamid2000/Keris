import * as T from 'three'
import {scene,time} from './craft.js'
import {hulk} from './boats.js'

export const WRECKS=[
  {id:'jong',x:28,z:-62,a:.6,tilt:.32,pitis:30,item:'tembikar'},
  {id:'ghali',x:22,z:74,a:-.9,tilt:-.4,pitis:25,item:'emas'},
  {id:'pinas',x:2,z:-152,a:2.1,tilt:.25,pitis:40,item:'kain'}
]
export const CHEST={reach:2.4}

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

export function createSeabed({ground,sea,surface,random}){
  const root=new T.Group();root.visible=false;scene.add(root)
  const far=new T.PlaneGeometry(130,400,33,100).rotateX(-Math.PI/2).translate(91,0,0),fp=far.attributes.position
  for(let i=0;i<fp.count;i++)fp.setY(i,ground(fp.getX(i),fp.getZ(i))-.05)
  far.computeVertexNormals()
  root.add(new T.Mesh(far,new T.MeshStandardMaterial({color:0x8c7f62,roughness:1})))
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
    const chest=new T.Group(),wood=new T.MeshStandardMaterial({color:0x5a3a22}),band=new T.MeshStandardMaterial({color:0xc8a040,metalness:.6,roughness:.4})
    const box=new T.Mesh(new T.BoxGeometry(.7,.4,.45),wood);box.position.y=.2
    const lid=new T.Group(),top=new T.Mesh(new T.BoxGeometry(.72,.14,.47),wood);top.position.set(0,.07,.23);lid.add(top);lid.position.set(0,.4,-.23)
    const strap=new T.Mesh(new T.BoxGeometry(.06,.42,.48),band);strap.position.y=.21
    chest.add(box,lid,strap)
    const cx=w.x+Math.cos(w.a)*2.4,cz=w.z-Math.sin(w.a)*2.4,cy=ground(cx,cz)
    chest.position.set(cx,cy,cz);chest.rotation.y=w.a+.4;root.add(chest)
    return {...w,chest,lid,x:cx,y:cy,z:cz}
  })

  const SCHOOL=9,schools=[]
  for(let i=0;i<26;i++){
    const [x,z]=i<WRECKS.length*2?[WRECKS[i%WRECKS.length].x+3,WRECKS[i%WRECKS.length].z-2]:spots[Math.floor(random()*spots.length)]??[30,0]
    schools.push({x,z,y:(ground(x,z)+surface)/2,r:1.5+random()*2.5,w:(.25+random()*.35)*(random()<.5?-1:1),p:random()*6,hue:random(),flee:0,fx:0,fz:0})
  }
  const fish=new T.InstancedMesh(new T.ConeGeometry(.06,.3,5).rotateX(Math.PI/2),new T.MeshStandardMaterial({roughness:.4,metalness:.2,emissive:0x203a40}),schools.length*SCHOOL)
  schools.forEach((s,i)=>{for(let k=0;k<SCHOOL;k++)fish.setColorAt(i*SCHOOL+k,c.setHSL(s.hue<.5?.55:.12,s.hue<.5?.15:.7,.55+.1*((k*7)%3)))})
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
        m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,head,0)),sc.set(1,1,1+.1*Math.sin(time.value*12+k)));fish.setMatrixAt(i*SCHOOL+k,m)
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
