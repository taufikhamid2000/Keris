// Crowd and bird reactions to the opening volley. Pure functions of elapsed
// seconds, so a replay with the same clock gives the same poses.
// Clock: 0 distant gun flash, 1.2 water erupts by the near boats, 5 pier hit.

export const VOLLEY={flash:0,water:1.2,pier:5}
// Assumed impact points. Shared with the bombardment owner; change both together.
export const SPLASH=[7,1.5],PIER=[10,-4.2]
// Sea lies towards +x. Facing away from it is a yaw of -PI/2.
export const AWAY=-Math.PI/2
export const CALM=Object.freeze({look:0,turn:0,crouch:0,lean:0,cover:0,walk:true,halt:0})

const clamp01=x=>x<0?0:x>1?1:x
const ease=x=>{x=clamp01(x);return x*x*(3-2*x)}
const dist=(x,z,[a,b])=>Math.hypot(x-a,z-b)
// Brief recoil that settles: zero before the hit, peaks near 0.15 s.
const recoil=s=>s<=0?0:Math.exp(-6*s)*Math.sin(Math.min(s,.52)*6)

// Stable per-person jitter in [0, 1) from the anchor position.
export function jitter(x,z){
 const v=Math.sin(x*12.9898+z*78.233)*43758.5453
 return v-Math.floor(v)
}

// Role from the existing markers: gesture 1 = merchant at a counter,
// gesture 2 = porter with a basket, walk > 0 = moving porter.
export function role({x,gesture,walk}){
 if(walk)return 'runner'
 if(x>1.5)return 'waterside'
 if(gesture===1)return 'merchant'
 if(gesture===2)return 'porter'
 return 'bystander'
}

// Pose offsets for one person. raid null or not finite: calm, no offsets.
// look: head turned towards the sea (0..1). turn: body turned away (0..1).
// crouch: 0..1. lean: forward tilt in radians, negative is a recoil back.
// cover: arms raised over the head (0..1). walk: keep the calm walk cycle;
// once false, halt is the raid time when the person stopped.
export function pose(p,raid){
 if(raid==null||!Number.isFinite(raid)||raid<0)return CALM
 const j=jitter(p.x,p.z),kind=role(p)
 const d1=dist(p.x,p.z,SPLASH),d2=dist(p.x,p.z,PIER)
 // Heads turn towards the flash after a beat, then the splash startles everyone.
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

// flap 0..1 replaces gliding with steady wingbeats.
// Birds lift off the water and spread outwards after the splash and again after the pier hit.
export function scatter(raid,phase){
 if(raid==null||!Number.isFinite(raid)||raid<0)return {rise:0,spread:0,flap:0}
 const j=phase/6.283
 const a=ease((raid-VOLLEY.water-.08-.25*j)/1.6),b=ease((raid-VOLLEY.pier-.06-.2*j)/1.4)
 const lift=.6*a+.4*b
 const excite=Math.max(ease((raid-VOLLEY.water)/.3)*(1-ease((raid-VOLLEY.water-4)/2)),ease((raid-VOLLEY.pier)/.3))
 return {rise:9*lift,spread:14*lift,flap:excite}
}
