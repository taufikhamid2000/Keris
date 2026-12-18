import * as T from 'three'
import {scene,oval,line,face,flush} from './craft.js'

export const HEN={walk:.5,run:3.2,shy:2.6,roam:5,flee:1.4}

export function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function newFlock(yards,perYard,random,k=HEN){
  const flock=[]
  for(const [hx,hz] of yards)for(let i=0;i<perYard;i++){
    const a=random()*6.283,r=random()*2.5
    flock.push({k,hx,hz,x:hx+Math.cos(a)*r,z:hz+Math.sin(a)*r,yaw:random()*6.283,act:'peck',t:random()*2,tx:hx,tz:hz,phase:random()*6.283,fled:0})
  }
  return flock
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function stepFlock(flock,dt,player,ok,random,onFlee){
  for(const h of flock){
    const K=h.k??HEN
    h.phase+=dt
    h.fled=Math.max(0,h.fled-dt)
    const d=player?Math.hypot(h.x-player.x,h.z-player.z):Infinity
    if(d<K.shy&&h.act!=='run'){
      h.act='run';h.t=K.flee+random()*.6
      h.yaw=Math.atan2(h.x-player.x,h.z-player.z)+(random()-.5)*.8
      if(h.fled===0)onFlee?.(h)
      h.fled=3
    }
    h.t-=dt
    if(h.t<=0){
      if(random()<.55){
        const a=random()*6.283,r=random()*K.roam
        h.tx=h.hx+Math.cos(a)*r;h.tz=h.hz+Math.sin(a)*r;h.act='walk';h.t=2+random()*3
      }else{h.act='peck';h.t=1.5+random()*2.5}
    }
    if(h.act==='walk'){
      const want=Math.atan2(h.tx-h.x,h.tz-h.z)
      h.yaw+=Math.max(-4*dt,Math.min(4*dt,wrap(want-h.yaw)))
      if(Math.hypot(h.tx-h.x,h.tz-h.z)<.3){h.act='peck';h.t=1+random()*2}
    }
    if(h.act==='walk'||h.act==='run'){
      const v=(h.act==='run'?K.run:K.walk)*dt
      const nx=h.x+Math.sin(h.yaw)*v,nz=h.z+Math.cos(h.yaw)*v
      if(ok(nx,nz)&&Math.hypot(nx-h.hx,nz-h.hz)<K.roam+(h.act==='run'?K.roam+3:3)){h.x=nx;h.z=nz}
      else if(h.act==='run'&&player){
        const away=Math.atan2(h.x-player.x,h.z-player.z)
        for(const offset of [0,.55,-.55,1,-1,1.46,-1.46,2,-2]){
          const a=away+offset,x=h.x+Math.sin(a)*v,z=h.z+Math.cos(a)*v
          if(!ok(x,z)||Math.hypot(x-h.hx,z-h.hz)>=K.roam*2+3)continue
          h.yaw=a;h.x=x;h.z=z;break
        }
      }
      else{h.yaw+=PI2*(.3+random()*.4);if(h.act==='walk')h.act='peck'}
    }
  }
}
const PI2=Math.PI*2

export function henPose(h){
  const moving=h.act!=='peck'
  return {
    bob:moving?.03*Math.sin(h.phase*(h.act==='run'?22:9)):0,
    peck:h.act==='peck'?Math.max(0,Math.sin(h.phase*5.3))**4*.9:0,
    lean:h.act==='run'?.35:0,
    flap:h.act==='run'?.8*Math.abs(Math.sin(h.phase*28)):0,
    step:moving?Math.sin(h.phase*(h.act==='run'?24:10))*.6:0
  }
}

function part(parent,fn){
  const g=new T.Group();parent.add(g);fn();flush(g,false);return g
}
export function hens(flock){
  const BODY=['#8a4a22','#a0602c','#d8d2c2','#6e3a1c'],RED='#c0281c',LEG='#c8a040'
  return flock.map((h,i)=>{
    const g=new T.Group();scene.add(g)
    const c=BODY[i%BODY.length]
    part(g,()=>{
      oval(0,.22,-.01,.1,.1,.14,c,8,6)
      oval(0,.21,.07,.08,.09,.08,c,8,5)
      line([0,.26,-.12],[0,.36,-.2],.03,'#1e2a1e')
      line([.02,.25,-.12],[.03,.33,-.22],.025,'#2a3a2a')
    })
    const wings=[-1,1].map(s=>{
      const w=new T.Group();w.position.set(s*.08,.24,-.01);g.add(w)
      part(w,()=>oval(0,-.01,0,.03,.065,.11,'#5e3218',6,4))
      return w
    })
    const head=new T.Group();head.position.set(0,.29,.12);g.add(head)
    part(head,()=>{
      oval(0,.04,.02,.042,.048,.048,c,8,5)
      oval(0,.09,.02,.012,.03,.035,RED,6,4)
      oval(0,-.005,.06,.012,.022,.012,RED,5,4)
      face('plain',[[-.012,.035,.065],[.012,.035,.065],[0,.03,.11]],'#d8a838')
    })
    const legs=[-1,1].map(s=>{
      const l=new T.Group();l.position.set(s*.04,.12,0);g.add(l)
      part(l,()=>{line([0,0,0],[0,-.11,0],.012,LEG);line([0,-.11,0],[0,-.11,.05],.008,LEG)})
      return l
    })
    return {g,head,wings,legs}
  })
}
export function place(rigs,flock,heightAt){
  flock.forEach((h,i)=>{
    const {g,head,wings,legs}=rigs[i],p=henPose(h)
    g.position.set(h.x,heightAt(h.x,h.z)+Math.abs(p.bob)*.5,h.z)
    g.rotation.set(p.lean*.4,h.yaw,0,'YXZ')
    head.position.z=.12+p.bob
    head.rotation.x=p.peck
    wings.forEach((w,k)=>w.rotation.z=(k?1:-1)*p.flap)
    legs.forEach((l,k)=>l.rotation.x=(k?1:-1)*p.step)
  })
}
