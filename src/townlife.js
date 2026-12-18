import * as T from 'three'
import {scene,box,oval,cyl,flush,PI,sin,cos,abs,min,max} from './craft.js'
import {figure} from './life.js'
import {PEOPLE,FIND,whereIs,wanted} from './kenalan.js'
import {newHerd,rigs as horseRigs,pose as horsePose} from './horses.js'
import {soldier} from './patrols.js'
import {SHRINE,ROUTES} from './land.js'

export const PRAYERS=[['Subuh',5.2],['Zohor',13.1],['Asar',16.4],['Maghrib',19.2],['Isyak',20.6]]
export const PRAYER_LENGTH=.45
export function praying(hour){
  const h=((hour%24)+24)%24
  return PRAYERS.find(([,at])=>h>=at&&h<at+PRAYER_LENGTH)??null
}
export const SILAT=[[7,9],[16.6,18.6]]
export const sparring=hour=>SILAT.some(([a,b])=>hour>=a&&hour<b)
const RIDE=[...ROUTES.masjid.slice(0,6),...ROUTES.hulu.slice(1)]

function group(build){
  const g=new T.Group();scene.add(g);build();flush(g,false);return g
}
const wrap=a=>Math.atan2(sin(a),cos(a))

export function createTownLife({floor}){
  const people=Object.entries(PEOPLE).map(([id,p])=>{
    const rig=figure(0,0,0,p.kind,p.shirt,p.skirt,p.size??1,0,0,false)
    rig.body.visible=false
    return {id,name:p.name,x:Infinity,z:Infinity,a:0,p:rig,placed:false,lines:p.idle}
  })
  const finds=Object.fromEntries(Object.entries(FIND).map(([k,[x,z]])=>{
    const g=group(()=>k==='tepak'?(box(0,.07,0,.32,.14,.24,'#c8a048','plain'),box(0,.15,0,.34,.02,.26,'#a07830','plain')):(box(0,.12,0,.5,.24,.3,'#6b4a2c'),box(0,.25,0,.52,.03,.32,'#3a2618')))
    g.position.set(x,floor(x,z),z);g.visible=false
    return [k,g]
  }))
  const walker=(kind,shirt,skirt,size)=>{const r=figure(0,0,0,kind,shirt,skirt,size,0,1,false);r.body.visible=false;return r}
  const thief=walker(0,'#3a2c24','#2a1d16',1),child=walker(2,'#e79025','#245666',.66),mother=figure(0,0,0,1,'#245666','#a22e1f',1,0,0,false)
  mother.body.visible=false
  const tolls=[0,1].map(()=>{const r=soldier();r.body.visible=false;return r})
  const extras={child:{id:'child',name:'Small boy',x:Infinity,z:Infinity,p:child,lines:[]},mother:{id:'mother',name:'Mother',x:Infinity,z:Infinity,p:mother,lines:[]}}

  const H=9*.7,FZ=.7
  const rows=[]
  for(let r=0;r<2;r++)for(let k=0;k<5;k++)rows.push([-2.6+r*1.2,-2.4+k*1.2])
  rows.push([-5.2,0])
  const jemaah=rows.map(([lz,lx],i)=>{
    const rig=figure(0,0,0,i===rows.length-1?0:i%3?2:0,i===rows.length-1?'#f1efe2':['#f1efe2','#d8d0b8','#e8e4da'][i%3],'#2f3f66',1,0,0,false)
    const x=SHRINE[0]+lz,z=SHRINE[1]-lx
    rig.body.position.set(x,floor(x,z)+FZ,z);rig.body.rotation.y=-PI/2;rig.body.visible=false
    return rig
  })
  const pairs=[[-74,9.5],[-74.5,13.2]].map(([x,z])=>[0,1].map(k=>{
    const rig=walker(0,k?'#2a2a2a':'#a22e1f','#353540',1)
    return {rig,cx:x,cz:z,k}
  }))

  const herd=newHerd([[RIDE[0][0],RIDE[0][1]],[RIDE.at(-1)[0],RIDE.at(-1)[1]]],()=>.5)
  herd.forEach(h=>{h.rider=true})
  const steeds=horseRigs(herd)
  const riders=herd.map((h,i)=>({h,s:i?total(RIDE)*.6:0,dir:i?-1:1,rig:figure(0,0,0,0,i?'#2f3f66':'#a22e1f','#353540',1,0,1,false)}))
  function total(p){let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l}
  function at(p,s){
    for(let i=1;i<p.length;i++){
      const [a,b]=p[i-1],[c,d]=p[i],l=Math.hypot(c-a,d-b)
      if(s<=l)return [a+(c-a)*s/l,b+(d-b)*s/l,Math.atan2(c-a,d-b)]
      s-=l
    }
    const [a,b]=p.at(-2),[c,d]=p.at(-1)
    return [c,d,Math.atan2(c-a,d-b)]
  }
  const L=total(RIDE)

  function legs(rig,phase,amp){
    rig.legs[0].rotation.x=amp*sin(phase);rig.legs[1].rotation.x=-amp*sin(phase)
    rig.arms[0].rotation.x=-.7*amp*sin(phase);rig.arms[1].rotation.x=.7*amp*sin(phase)
  }

  return {
    folk:[...people,extras.child,extras.mother],
    update({hour,log,player,street,dt,t}){
      for(const q of people){
        const w=whereIs(q.id,log,hour),near=(x,z)=>Math.hypot(player.x-x,player.z-z)<28
        const [x,z,a]=w?w.at:[Infinity,Infinity,0]
        const moved=x!==q.x||z!==q.z
        if(!q.placed||moved&&!near(q.x,q.z)&&!near(x,z)){q.x=x;q.z=z;q.a=a;q.placed=true}
        q.p.body.visible=Number.isFinite(q.x)
        if(!q.p.body.visible)continue
        q.p.body.position.set(q.x,floor(q.x,q.z),q.z)
        const yaw=q.p.talk??q.a
        q.p.body.rotation.y+=wrap(yaw-q.p.body.rotation.y)*min(1,dt*6)
        q.p.head.rotation.y=.2*sin(t*.9+q.x)
        q.p.arms[1].rotation.x=q.id==='awang'&&!q.p.talk?-.6-.5*abs(sin(t*3)):0
      }
      for(const [k,g] of Object.entries(finds))g.visible=wanted(log,k)
      const ev=street.ev
      thief.body.visible=ev?.kind==='thief'&&ev.phase==='run'
      if(thief.body.visible){
        const [nx,nz]=[ev.x-thief.body.position.x,ev.z-thief.body.position.z]
        if(abs(nx)+abs(nz)>.001)thief.body.rotation.y=Math.atan2(nx,nz)
        thief.body.position.set(ev.x,floor(ev.x,ev.z),ev.z);legs(thief,t*11,.8)
      }
      const kid=ev?.kind==='child'
      child.body.visible=kid;mother.body.visible=kid
      extras.child.x=kid&&ev.phase!=='home'?ev.x:Infinity;extras.child.z=kid?ev.z:Infinity
      extras.mother.x=kid?ev.home[0]:Infinity;extras.mother.z=kid?ev.home[1]:Infinity
      if(kid){
        const moving=ev.phase==='follow'&&Math.hypot(player.x-ev.x,player.z-ev.z)>2.4
        const lx=child.body.position.x,lz=child.body.position.z
        child.body.position.set(ev.x,floor(ev.x,ev.z),ev.z)
        if(moving&&Math.hypot(ev.x-lx,ev.z-lz)>.001)child.body.rotation.y=Math.atan2(ev.x-lx,ev.z-lz)
        legs(child,t*9,moving?.6:0)
        mother.body.position.set(ev.home[0],floor(ev.home[0],ev.home[1]),ev.home[1])
        mother.body.rotation.y=Math.atan2(ev.x-ev.home[0],ev.z-ev.home[1])
      }
      tolls.forEach((r,k)=>{
        const on=ev?.kind==='toll'
        r.body.visible=on&&!(ev.phase==='freed'&&ev.t>25)
        if(!r.body.visible)return
        if(ev.phase==='bully'){
          const x=ev.x-1+2*k,z=ev.z+.6
          r.body.position.set(x,floor(x,z),z);r.body.rotation.y=Math.atan2(-49-x,-9.9-z)
          r.arms[1].rotation.x=-.4-.3*abs(sin(t*2+k));r.legs[0].rotation.x=r.legs[1].rotation.x=0
        }else{
          const [nx,nz]=ev.noise,px=r.body.position.x,pz=r.body.position.z,d=Math.hypot(nx-px,nz-pz)
          if(d>1.2){const v=min(d,1.4*dt),x=px+(nx-px)/d*v,z=pz+(nz-pz)/d*v;r.body.position.set(x,floor(x,z),z);r.body.rotation.y=Math.atan2(nx-px,nz-pz);legs(r,t*7,.45)}
          else legs(r,0,0)
        }
      })
      const pray=praying(hour)
      jemaah.forEach((r,i)=>{
        r.body.visible=!!pray
        if(!pray)return
        const c=((((hour%24)-pray[1])*120+i*.15)%20+20)%20
        const bow=c<6?0:c<9?1.3:c<11?0:c<16?1.9:.25,down=c<11?0:c<16?.55:.45
        r.hips.rotation.x+=(bow-r.hips.rotation.x)*min(1,dt*4)
        const base=floor(r.body.position.x,r.body.position.z)+FZ-down
        r.body.position.y+=(base-r.body.position.y)*min(1,dt*4)
      })
      const spar=sparring(hour)
      for(const pair of pairs)for(const s of pair){
        s.rig.body.visible=spar
        if(!spar)continue
        const ang=t*.6+s.k*PI,r=1.1
        const x=s.cx+r*cos(ang),z=s.cz+r*sin(ang)
        s.rig.body.position.set(x,floor(x,z),z)
        s.rig.body.rotation.y=Math.atan2(s.cx-x,s.cz-z)
        const beat=sin(t*4+s.k*2)
        s.rig.arms[0].rotation.x=-1.2+.6*beat;s.rig.arms[1].rotation.x=-.4-.6*beat
        s.rig.arms[0].rotation.z=-.3;s.rig.arms[1].rotation.z=.3
        s.rig.legs[0].rotation.x=.35*beat;s.rig.legs[1].rotation.x=-.2*beat
      }
      for(const r of riders){
        const [x,z]=at(RIDE,r.s),ahead=at(RIDE,r.s+r.dir*2.5)
        const blocked=Math.hypot(player.x-ahead[0],player.z-ahead[1])<2.6
        const v=blocked?0:2.6
        r.h.speed+=(v-r.h.speed)*min(1,dt*2)
        r.s+=r.dir*r.h.speed*dt
        if(r.s>L){r.s=L;r.dir=-1}if(r.s<0){r.s=0;r.dir=1}
        const [nx,nz,na]=at(RIDE,r.s)
        r.h.x=nx;r.h.z=nz;r.h.a=r.dir>0?na:na+PI
        r.rig.body.position.set(nx,floor(nx,nz)+.8,nz);r.rig.body.rotation.y=r.h.a
        r.rig.legs[0].rotation.set(-.45,0,-.62);r.rig.legs[1].rotation.set(-.45,0,.62)
        for(const a of r.rig.arms)a.rotation.x=-.55
      }
      horsePose(steeds,herd,floor,t,dt)
    }
  }
}
