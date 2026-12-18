import * as T from 'three'
import {scene,oval,pole,line,face,cyl,flush,time,R,PI,sin,cos,abs,min,max} from './craft.js'
import {newFlock,stepFlock} from './chickens.js'
import {riverZ} from './land.js'

export const KINDS={
  kambing:{walk:.6,run:3.4,shy:3.2,roam:7,flee:1.6},
  kerbau:{walk:.35,run:0,shy:0,roam:6,flee:0},
  kera:{walk:1.1,run:4.6,shy:5,roam:9,flee:2.2},
  kancil:{walk:.8,run:6.5,shy:8,roam:10,flee:2.6},
  bangau:{walk:.3,run:5.5,shy:5.5,roam:7,flee:3.2}
}
export const HERDS=[
  ['kambing',[[-147,54],[-136,40],[-55,-118]],3],
  ['kerbau',[[-152,-12],[-170,2]],1],
  ['kera',[[-205,-55],[-196,25],[-122,118],[-62,-146]],4],
  ['kancil',[[-212,-20],[-172,-118]],2],
  ['bangau',[[-160,-6],[-176,-14],[-100,27]],3]
]
export const BUAYA={patrol:22,speed:2.2,reach:14,bite:1.4,home:[-95,-175]}

function piece(parent,x,y,z,fn){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);fn();flush(g,false);return g
}
function beast(kind){
  const g=new T.Group();scene.add(g)
  const S={
    kambing:{len:.45,h:.5,w:.2,leg:.42,col:pick2(['#e8e2d6','#4a3a30','#8a6a4a']),head:.14},
    kerbau:{len:1.05,h:1,w:.5,leg:.7,col:'#3e3a38',head:.3},
    kera:{len:.3,h:.42,w:.15,leg:.3,col:'#8a7458',head:.12},
    kancil:{len:.28,h:.3,w:.1,leg:.28,col:'#9a6a3e',head:.08},
    bangau:{len:.22,h:.72,w:.12,leg:.55,col:'#f4f2ea',head:.07}
  }[kind]
  const body=piece(g,0,0,0,()=>{
    if(kind==='bangau'){
      oval(0,S.h,0,S.w,S.w*1.1,S.len,S.col,8,6)
      for(const s of [-1,1])face('plain',[[s*S.w*.6,S.h+.05,.1],[s*S.w*1.5,S.h+.03,-.12],[s*S.w*.6,S.h,-.25]],S.col)
      return
    }
    oval(0,S.h,0,S.w,S.w*1.05,S.len,S.col,10,7)
    if(kind==='kera')pole([0,S.h,-S.len*.9],[0,S.h+.35,-S.len*1.4],.02,S.col,'plain',5,.012)
    else pole([0,S.h+.05,-S.len*.95],[0,S.h-.15,-S.len*1.05],.03,S.col,'plain',5,.015)
  })
  const head=piece(g,0,S.h+(kind==='bangau'?.05:.08),S.len*.85,()=>{
    if(kind==='bangau'){
      pole([0,0,0],[0,.35,.08],.025,S.col,'plain',6,.02)
      oval(0,.4,.1,.05,.05,.07,S.col,6,4)
      pole([0,.4,.15],[0,.37,.33],.012,'#e0b030','plain',4,.004)
      return
    }
    oval(0,.05,.08,S.head*.8,S.head,S.head*1.2,S.col,8,6)
    if(kind==='kambing')for(const s of [-1,1])pole([s*.05,.15,.05],[s*.09,.27,-.08],.018,'#d8d0b8','plain',4,.006)
    if(kind==='kerbau')for(const s of [-1,1]){pole([s*.15,.2,.05],[s*.55,.32,-.08],.05,'#c8bea8','plain',5,.03);pole([s*.55,.32,-.08],[s*.62,.5,-.25],.03,'#c8bea8','plain',5,.012)}
    if(kind==='kancil')for(const s of [-1,1])oval(s*.05,.12,.02,.02,.04,.015,S.col,5,4)
  })
  const legs=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([sx,sz])=>piece(g,sx*S.w*.55,S.leg,sz*S.len*.6,()=>pole([0,0,0],[0,-S.leg,0],kind==='kerbau'?.09:.025,kind==='bangau'?'#3a3028':S.col,'plain',5,kind==='kerbau'?.07:.02)))
  return {g,body,head,legs,kind,S}
}
const pick2=a=>a[Math.floor(R(0,a.length))]
function crocodile(){
  const g=new T.Group();scene.add(g)
  piece(g,0,0,0,()=>{
    oval(0,0,0,.42,.16,1.6,'#3c4a30',10,6)
    pole([0,0,1.4],[0,-.02,2.3],.16,'#3c4a30','plain',8,.08)
    pole([0,0,-1.4],[0,0,-3.1],.22,'#3c4a30','plain',8,.03)
    for(const s of [-1,1])oval(s*.12,.12,1.55,.06,.06,.06,'#c8b830',6,4)
    for(let k=0;k<8;k++)oval(0,.14,1-k*.45,.07,.06,.1,'#2c3824',5,4)
  })
  return g
}

export function createFauna({ok,floor,random}){
  const herds=HERDS.map(([kind,homes,n])=>{
    const flock=newFlock(homes,n,random,KINDS[kind])
    const rigs=flock.map(()=>beast(kind))
    return {kind,flock,rigs}
  })
  const crocs=[[-110,0],[-178,0]].map(([x])=>({x,z:riverZ(x),hx:x,dir:1,g:crocodile(),cool:0}))
  const flies=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:240},(_,i)=>{const x=R(-190,-100),z=riverZ(x)+R(-9,14);return [x,R(.5,2.6),z]}).flat(),3)),
    new T.PointsMaterial({color:0xe8ff70,size:.12,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(flies)
  const bats=Array.from({length:7},(_,i)=>{const g=piece(scene,0,0,0,()=>{for(const s of [-1,1])face('plain',[[0,0,.06],[s*.22,.04,0],[0,0,-.06]],'#1a1614')});return {g,p:i*.9,r:R(8,18)}})
  return {
    herds,
    step(dt,player,hour,swimming,onBite){
      for(const h of herds){
        stepFlock(h.flock,dt,player,(x,z)=>h.kind==='bangau'||ok(x,z),random)
        h.flock.forEach((a,i)=>{
          const r=h.rigs[i],moving=a.act==='walk'||a.act==='run'
          const fly=h.kind==='bangau'&&a.act==='run'
          r.g.position.set(a.x,floor(a.x,a.z)+(fly?min(6,(r.lift=(r.lift??0)+dt*3)):(r.lift=0)),a.z);r.g.rotation.y=a.yaw
          const sw=moving?sin(a.phase*(a.act==='run'?16:7)):0
          r.legs.forEach((l,k)=>l.rotation.x=(k===0||k===3?1:-1)*sw*(fly?0:.6))
          r.head.rotation.x=a.act==='peck'?(h.kind==='kerbau'?.5:.7)+.15*sin(a.phase*3):0
          if(h.kind==='kera'&&a.act==='peck')r.g.position.y+=.05*abs(sin(a.phase*5))
          r.g.visible=!(fly&&r.lift>=6)
        })
      }
      for(const c of crocs){
        c.cool=max(0,c.cool-dt)
        const d=player?Math.hypot(player.x-c.x,player.z-c.z):Infinity
        if(swimming&&d<BUAYA.reach&&!c.cool){
          const v=BUAYA.speed*dt;c.x+=(player.x-c.x)/d*v;c.z+=(player.z-c.z)/d*v
          c.g.rotation.y=Math.atan2(player.x-c.x,player.z-c.z)
          if(d<BUAYA.bite){c.cool=20;onBite?.(c)}
        }else{
          c.x+=c.dir*.6*dt
          if(abs(c.x-c.hx)>BUAYA.patrol)c.dir*=-1
          c.z+=(riverZ(c.x)-c.z)*min(1,dt)
          c.g.rotation.y=c.dir>0?PI/2:-PI/2
        }
        c.g.position.set(c.x,-1.12+.03*sin(time.value+c.hx),c.z)
      }
      const h=((hour%24)+24)%24,dark=h>=19.5||h<5,dusk=h>=18.2&&h<20.2
      flies.material.opacity=dark?.55+.4*sin(time.value*3):0;flies.visible=dark
      bats.forEach((b,i)=>{
        b.g.visible=dusk
        if(!dusk)return
        const a=time.value*1.3+b.p
        b.g.position.set(-150+cos(a)*b.r,7+2*sin(a*2.3),52+sin(a)*b.r);b.g.rotation.y=-a;b.g.rotation.z=.6*sin(time.value*18+i)
      })
    },
    crocs
  }
}
