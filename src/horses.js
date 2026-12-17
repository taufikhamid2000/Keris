import * as T from 'three'
import {scene,box,cyl,oval,pole,line,flush,PI,sin,cos,abs,max,min} from './craft.js'

export const HORSE={walk:2.8,gallop:8.5,turn:2.6,back:1.48,eye:2.47,reach:2.4,graze:1.1,length:.95,side:.32}
const COATS=[['#6b3f24','#2a1d16'],['#8a4b2a','#3b2418'],['#9b9589','#4a4440'],['#3a2c24','#1c1612']]
const wrap=a=>Math.atan2(sin(a),cos(a))

export function newHerd(spots,random){
  return spots.map(([x,z,pen],i)=>({x,z,a:random()*PI*2,speed:0,phase:random()*6,rider:false,coat:i%COATS.length,
    pen:pen??null,goal:null,wait:random()*4,graze:pen?0:Infinity,lift:0}))
}

export function steer(h,dx,dz,dt,run){
  const want=Math.hypot(dx,dz)
  const top=want?(run?HORSE.gallop:HORSE.walk):0
  h.speed+=(top-h.speed)*min(1,dt*(top>h.speed?1.6:3.2))
  if(want){
    const target=Math.atan2(dx,dz),d=wrap(target-h.a)
    h.a+=Math.sign(d)*min(abs(d),HORSE.turn*dt*(1+.6*(h.speed<1)))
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
  const k=min(1,1.1/HORSE.walk)
  if(ok(h.x+mx*k,h.z+mz*k)){h.x+=mx*k;h.z+=mz*k}else{h.goal=null;h.wait=1}
}

export function footprint(h,x=h.x,z=h.z){
  const fx=sin(h.a),fz=cos(h.a),sx=fz,sz=-fx,L=HORSE.length,W=HORSE.side
  return [[x,z],[x+fx*L,z+fz*L],[x-fx*L,z-fz*L],[x+fx*L+sx*W,z+fz*L+sz*W],[x+fx*L-sx*W,z+fz*L-sz*W],[x-fx*L+sx*W,z-fz*L+sz*W],[x-fx*L-sx*W,z-fz*L-sz*W]]
}

export function nearest(herd,x,z,reach=HORSE.reach){
  let best=null,d0=reach
  for(const h of herd){const d=Math.hypot(h.x-x,h.z-z);if(!h.rider&&d<d0){best=h;d0=d}}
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

const GAIT=[0,.5,.5,0]
export function pose(rigs,herd,heightAt,t,dt){
  herd.forEach((h,i)=>{
    const r=rigs[i],y=heightAt(h.x,h.z),run=h.speed>4.2
    r.g.position.set(h.x,y,h.z);r.g.rotation.y=h.a
    h.phase+=h.speed*(run?.38:.62)*dt
    const amp=min(1,h.speed/2)*(run?.75:.42)
    r.legs.forEach((leg,k)=>{
      const p=2*PI*(h.phase+(run?[0,.15,.55,.7][k]:GAIT[k]))
      leg.upper.rotation.x=amp*sin(p)
      leg.lower.rotation.x=(k<2?1:-1)*max(0,sin(p+1))*amp*1.1
    })
    r.trunk.position.y=(run?.09:.025)*abs(sin(2*PI*h.phase))*min(1,h.speed/2)
    r.trunk.rotation.x=run?.06*sin(2*PI*h.phase):0
    const down=h.speed<.3&&h.graze>0?1:0
    r.neck.rotation.x+=((down?1.05:run?.28:.05*sin(t*.7+i))-r.neck.rotation.x)*.08
    r.head.rotation.x=down?.4:.1*sin(t*1.3+i)
    r.tail.rotation.z=.18*sin(t*1.7+i*2)
    r.tail.rotation.x=run?-.7:-.1
  })
}
