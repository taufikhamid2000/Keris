
import {VOLLEY,SPLASH,PIER} from './volley.js'
export {VOLLEY,SPLASH,PIER}
export const AWAY=-Math.PI/2
export const CALM=Object.freeze({look:0,turn:0,crouch:0,lean:0,cover:0,walk:true,halt:0})

const clamp01=x=>x<0?0:x>1?1:x
const ease=x=>{x=clamp01(x);return x*x*(3-2*x)}
const dist=(x,z,[a,b])=>Math.hypot(x-a,z-b)
const recoil=s=>s<=0?0:Math.exp(-6*s)*Math.sin(Math.min(s,.52)*6)

export function jitter(x,z){
 const v=Math.sin(x*12.9898+z*78.233)*43758.5453
 return v-Math.floor(v)
}

export function role({x,gesture,walk}){
 if(walk)return 'runner'
 if(x>1.5)return 'waterside'
 if(gesture===1)return 'merchant'
 if(gesture===2)return 'porter'
 return 'bystander'
}

export function pose(p,raid){
 if(raid==null||!Number.isFinite(raid)||raid<0)return CALM
 const j=jitter(p.x,p.z),kind=role(p)
 const d1=dist(p.x,p.z,SPLASH),d2=dist(p.x,p.z,PIER)
 const seen=ease((raid-.45-.35*j)/.6)
 const t1=VOLLEY.water+.12+.035*d1+.22*j
 const t2=VOLLEY.pier+.1+.03*d2+.18*j
 const near=clamp01(1.6-d1/9)
 const first=ease((raid-t1)/.55),second=ease((raid-t2)/.45)
 const jolt=recoil(raid-t1)*(.4+.6*near)+recoil(raid-t2)
 let turn=0,crouch=0,cover=0,lean=0
 if(kind==='waterside'){
  turn=ease((raid-t1-.1)/.7)
  crouch=.45*first+.55*second
  cover=Math.max(first*.8,second)
  lean=.18*Math.max(first,second)
 }else if(kind==='merchant'){
  crouch=.5*first+.5*second
  cover=.4*first+.6*second
  lean=.24*Math.max(first*.7,second)
 }else if(kind==='porter'||kind==='runner'){
  crouch=.4*first+.6*second
  cover=.3*first+.5*second
  lean=.2*Math.max(first,second)
 }else{
  crouch=.3*first+.6*second
  cover=.5*first+.5*second
  lean=.16*Math.max(first*.6,second)
 }
 const look=seen*(1-Math.max(first,turn))
 return {look,turn,crouch,lean:lean-.25*jolt,cover,walk:raid<t1,halt:t1}
}

export function scatter(raid,phase){
 if(raid==null||!Number.isFinite(raid)||raid<0)return {rise:0,spread:0,flap:0}
 const j=phase/6.283
 const a=ease((raid-VOLLEY.water-.08-.25*j)/1.6),b=ease((raid-VOLLEY.pier-.06-.2*j)/1.4)
 const lift=.6*a+.4*b
 const excite=Math.max(ease((raid-VOLLEY.water)/.3)*(1-ease((raid-VOLLEY.water-4)/2)),ease((raid-VOLLEY.pier)/.3))
 return {rise:9*lift,spread:14*lift,flap:excite}
}

export function flee(p,raid){
 if(raid==null||!Number.isFinite(raid)||raid<0)return 0
 const j=jitter(p.x,p.z),d1=dist(p.x,p.z,SPLASH),d2=dist(p.x,p.z,PIER)
 const start=role(p)==='merchant'?VOLLEY.pier+.5+.03*d2+.6*j:VOLLEY.water+.6+.035*d1+.5*j
 const s=raid-start,v=3.4+1.4*j
 return s<=0?0:s<.6?v*s*s/1.2:v*(s-.3)
}

export function along(path,d){
 for(let i=1;i<path.length;i++){
  const [ax,ay,az]=path[i-1],[bx,by,bz]=path[i],l=Math.hypot(bx-ax,bz-az)
  if(d<=l||i===path.length-1){
   const k=l?Math.min(1,d/l):1
   return {x:ax+(bx-ax)*k,y:ay+(by-ay)*k,z:az+(bz-az)*k,yaw:Math.atan2(bx-ax,bz-az),end:d>l&&i===path.length-1}
  }
  d-=l
 }
 const [x,y,z]=path[0]
 return {x,y,z,yaw:0,end:true}
}
