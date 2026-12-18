import * as T from 'three'
import {scene,box,cyl,oval,pole,line,face,flush,PI,sin,cos,abs,max,min} from './craft.js'

export const HORSE={walk:2.8,gallop:8.5,turn:2.6,back:1.48,eye:2.47,reach:2.4,graze:1.1,length:.95,side:.32,tall:2.6,seat:.8,name:'horse'}
export const GAJAH={walk:1.9,gallop:4.6,turn:1.1,back:2.9,eye:4.05,reach:3.6,graze:.8,length:2,side:.85,tall:4.4,seat:2.35,name:'elephant'}
const COATS=[['#6b3f24','#2a1d16'],['#8a4b2a','#3b2418'],['#9b9589','#4a4440'],['#3a2c24','#1c1612']]
const wrap=a=>Math.atan2(sin(a),cos(a))

export function newHerd(spots,random,spec=HORSE){
  return spots.map(([x,z,pen],i)=>({spec,x,z,a:random()*PI*2,speed:0,phase:random()*6,rider:false,coat:i%COATS.length,
    pen:pen??null,goal:null,wait:random()*4,graze:pen?0:Infinity,lift:0}))
}

export function steer(h,dx,dz,dt,run){
  const want=Math.hypot(dx,dz)
  const K=h.spec??HORSE,top=want?(run?K.gallop:K.walk):0
  h.speed+=(top-h.speed)*min(1,dt*(top>h.speed?1.6:3.2))
  if(want){
    const target=Math.atan2(dx,dz),d=wrap(target-h.a)
    h.a+=Math.sign(d)*min(abs(d),K.turn*dt*(1+.6*(h.speed<1)))
  }
  return [sin(h.a)*h.speed*dt,cos(h.a)*h.speed*dt]
}

export function roam(h,dt,random,ok){
  if(h.rider)return
  h.graze=max(0,h.graze-dt)
  if(!h.goal){
    h.wait-=dt
    h.speed*=max(0,1-dt*3)
    if(h.wait>0||!h.pen)return
    const {x,z,hx,hz}=h.pen
    h.goal=[x+(random()*2-1)*(hx-2),z+(random()*2-1)*(hz-2)]
  }
  const dx=h.goal[0]-h.x,dz=h.goal[1]-h.z,d=Math.hypot(dx,dz)
  if(d<.4){h.goal=null;h.wait=2+random()*6;h.graze=h.wait;return}
  const [mx,mz]=steer(h,dx/d,dz/d,dt,false)
  const k=min(1,1.1/(h.spec??HORSE).walk)
  if(ok(h.x+mx*k,h.z+mz*k)){h.x+=mx*k;h.z+=mz*k}else{h.goal=null;h.wait=1}
}

export function footprint(h,x=h.x,z=h.z){
  const K=h.spec??HORSE,fx=sin(h.a),fz=cos(h.a),sx=fz,sz=-fx,L=K.length,W=K.side
  return [[x,z],[x+fx*L,z+fz*L],[x-fx*L,z-fz*L],[x+fx*L+sx*W,z+fz*L+sz*W],[x+fx*L-sx*W,z+fz*L-sz*W],[x-fx*L+sx*W,z-fz*L+sz*W],[x-fx*L-sx*W,z-fz*L-sz*W]]
}

export function nearest(herd,x,z,reach){
  let best=null,d0=Infinity
  for(const h of herd){const d=Math.hypot(h.x-x,h.z-z);if(!h.rider&&!h.wild&&d<(reach??(h.spec??HORSE).reach)&&d<d0){best=h;d0=d}}
  return best
}

function piece(parent,x,y,z,fn){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  fn();flush(g,false)
  return g
}
export function rigs(herd){
  return herd.map(h=>{
    if(h.spec===GAJAH)return elephant()
    const [coat,mane]=COATS[h.coat],g=new T.Group()
    scene.add(g)
    const trunk=piece(g,0,0,0,()=>{
      oval(0,1.17,0,.3,.34,.72,coat,12,8)
      oval(0,1.2,.5,.3,.37,.36,coat,10,7)
      oval(0,1.22,-.52,.32,.36,.38,coat,10,7)
      box(0,1.53,-.02,.56,.07,.62,'#8f2e22','songket')
      box(0,1.58,-.06,.4,.08,.42,'#4a2e1f')
      cyl(0,1.66,.13,.05,.14,'#4a2e1f','plain',6)
      for(const s of [-1,1])line([s*.3,1.55,0],[s*.32,1.02,.02],.015,'#2a1d16')
    })
    const neck=piece(trunk,0,1.36,.72,()=>{
      pole([0,0,0],[0,.5,.38],.16,coat,'plain',9,.11)
      line([0,.12,-.08],[0,.62,.32],.06,mane)
    })
    const head=piece(neck,0,.52,.4,()=>{
      pole([0,0,0],[0,-.2,.46],.11,coat,'plain',8,.065)
      for(const s of [-1,1]){
        pole([s*.06,.06,.02],[s*.08,.2,-.02],.03,coat,'plain',5,.005)
        oval(s*.09,-.02,.16,.022,.022,.022,'#120c0a',5,4)
      }
      line([-.1,-.12,.3],[.1,-.12,.3],.012,'#2a1d16')
    })
    const legs=[[.17,.62],[-.17,.62],[.17,-.6],[-.17,-.6]].map(([x,z])=>{
      const upper=piece(trunk,x,1.02,z,()=>pole([0,0,0],[0,-.48,0],.085,coat,'plain',7,.06))
      const lower=piece(upper,0,-.48,0,()=>{
        pole([0,0,0],[0,-.44,0],.05,coat,'plain',6,.045)
        cyl(0,-.47,0,.06,.07,'#1c1612','plain',7)
      })
      return {upper,lower}
    })
    const tail=piece(trunk,0,1.3,-.88,()=>pole([0,0,0],[0,-.62,-.18],.07,mane,'plain',6,.03))
    return {g,trunk,neck,head,legs,tail}
  })
}

function elephant(){
  const g=new T.Group(),skin='#6e6863',dark='#4e4844'
  scene.add(g)
  const trunk=piece(g,0,0,0,()=>{
    oval(0,2.3,0,1.05,1.1,1.75,skin,14,9)
    oval(0,2.45,-1.1,.95,.95,.8,skin,10,7)
    box(0,3.45,-.1,1.7,.12,1.8,'#9c2f22','songket')
    for(const sx of [-1,1])for(const sz of [-1,1])cyl(sx*.7,4.1,-.1+sz*.75,.04,1.3,'#c99a43','plain',6)
    box(0,3.6,-.1,1.5,.4,1.6,'#5a3324')
    oval(0,4.85,-.1,1.05,.32,1.15,'#c99a43',10,6)
    oval(0,5.15,-.1,.15,.25,.15,'#e6ae60',6,4)
  })
  const neck=piece(trunk,0,2.6,1.55,()=>{
    oval(0,.25,.35,.75,.8,.65,skin,10,7)
    for(const s of [-1,1])face('plain',[[s*.55,.75,.2],[s*1.35,.45,-.1],[s*1.25,-.55,0],[s*.55,-.3,.3]],dark)
    for(const s of [-1,1])pole([s*.35,-.25,.75],[s*.42,-.55,1.45],.07,'#f1efe2','plain',6,.02)
  })
  const head=piece(neck,0,-.1,.95,()=>{
    for(let k=0;k<6;k++)pole([0,-k*.32,k*.06],[0,-(k+1)*.32,(k+1)*.07],.22-k*.025,skin,'plain',8,.2-k*.025)
  })
  const legs=[[.6,1],[-.6,1],[.6,-1.05],[-.6,-1.05]].map(([x,z])=>{
    const upper=piece(trunk,x,1.75,z,()=>pole([0,0,0],[0,-.9,0],.32,skin,'plain',9,.28))
    const lower=piece(upper,0,-.9,0,()=>{pole([0,0,0],[0,-.82,0],.28,skin,'plain',9,.3);cyl(0,-.85,0,.31,.08,'#d8d0b8','plain',9)})
    return {upper,lower}
  })
  const tail=piece(trunk,0,2.5,-1.85,()=>pole([0,0,0],[0,-1.1,-.15],.05,dark,'plain',5,.03))
  return {g,trunk,neck,head,legs,tail,big:true}
}
const GAIT=[0,.5,.5,0]
export function pose(rigs,herd,heightAt,t,dt){
  herd.forEach((h,i)=>{
    const r=rigs[i],y=heightAt(h.x,h.z),run=h.speed>(r.big?3:4.2)
    r.g.position.set(h.x,y,h.z);r.g.rotation.y=h.a
    h.phase+=h.speed*(r.big?.32:run?.38:.62)*dt
    const amp=min(1,h.speed/2)*(run?.75:.42)
    r.legs.forEach((leg,k)=>{
      const p=2*PI*(h.phase+(run?[0,.15,.55,.7][k]:GAIT[k]))
      leg.upper.rotation.x=amp*sin(p)
      leg.lower.rotation.x=(k<2?1:-1)*max(0,sin(p+1))*amp*1.1
    })
    r.trunk.position.y=(run?.09:.025)*abs(sin(2*PI*h.phase))*min(1,h.speed/2)
    r.trunk.rotation.x=run?.06*sin(2*PI*h.phase):0
    const down=h.speed<.3&&h.graze>0?1:0
    if(r.big){r.head.rotation.x=.25+.2*sin(t*.9+i);r.head.rotation.z=.15*sin(t*.6+i);r.neck.rotation.y=.08*sin(t*.4+i)}
    else{r.neck.rotation.x+=((down?1.05:run?.28:.05*sin(t*.7+i))-r.neck.rotation.x)*.08
    r.head.rotation.x=down?.4:.1*sin(t*1.3+i)}
    r.tail.rotation.z=.18*sin(t*1.7+i*2)
    r.tail.rotation.x=run?-.7:-.1
  })
}
