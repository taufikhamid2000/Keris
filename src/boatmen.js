export const BOATMEN={max:3,night:1,near:35,far:110,drop:160,slow:1.1,fast:2.1,turn:.9,accel:1.2,feel:7,
  tries:[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.4,-2.4],goal:[30,90],retarget:45,look:9,stop:4,wide:2,talk:4.5}
export const KINDS=['nelayan','tambang','saudagar']
export const NAMES={nelayan:'Fisherman',tambang:'Ferryman',saudagar:'Prahu merchant'}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const ahead=(hd,d)=>[-Math.sin(hd)*d,-Math.cos(hd)*d]
let serial=1

export function spawn(p,{fits,random,taken=[]}){
  for(let k=0;k<24;k++){
    const a=random()*Math.PI*2,d=BOATMEN.near+random()*(BOATMEN.far-BOATMEN.near)
    const x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d,hd=random()*Math.PI*2-Math.PI
    if(!fits(x,z,hd)||taken.some(q=>Math.hypot(q.x-x,q.z-z)<12))continue
    const r=random(),kind=r<.45?'nelayan':r<.8?'tambang':'saudagar'
    const pace=BOATMEN.slow+random()*(BOATMEN.fast-BOATMEN.slow)
    return {id:serial++,kind,x,z,hd,pace:kind==='saudagar'?Math.min(pace,1.6):pace,speed:pace*.5,goal:null,clock:0,stuck:0,hold:0,p:random()*6}
  }
  return null
}

function aim(b,random){
  const [lo,hi]=BOATMEN.goal,a=b.hd+(random()-.5)*2.2,[fx,fz]=ahead(a,lo+random()*(hi-lo))
  b.goal=[b.x+fx,b.z+fz];b.clock=BOATMEN.retarget;b.stuck=0
}

export function paddle(b,dt,{fits,random,blockers=[]}){
  if(b.hold>0){
    b.hold-=dt;b.speed=Math.max(0,b.speed-BOATMEN.accel*2*dt)
    const [mx,mz]=ahead(b.hd,b.speed*dt)
    if(fits(b.x+mx,b.z+mz,b.hd)){b.x+=mx;b.z+=mz}
    return
  }
  b.clock-=dt
  if(!b.goal||b.clock<=0||Math.hypot(b.goal[0]-b.x,b.goal[1]-b.z)<8||b.stuck>3)aim(b,random)
  const want=Math.atan2(-(b.goal[0]-b.x),-(b.goal[1]-b.z))
  let pick=null
  for(const off of BOATMEN.tries){
    const h=want+off,[fx,fz]=ahead(h,BOATMEN.feel)
    if(fits(b.x+fx,b.z+fz,h)){pick=h;break}
  }
  const turn=pick===null?0:wrap(pick-b.hd)
  if(pick===null)b.stuck+=dt
  b.hd=wrap(b.hd+Math.max(-BOATMEN.turn*dt,Math.min(BOATMEN.turn*dt,turn)))
  const [fx,fz]=ahead(b.hd,1)
  let near=Infinity
  for(const q of blockers){
    const dx=q.x-b.x,dz=q.z-b.z,along=dx*fx+dz*fz
    if(along>0&&Math.abs(dx*fz-dz*fx)<BOATMEN.wide)near=Math.min(near,along)
  }
  const room=near<BOATMEN.stop?0:near<BOATMEN.look?b.pace*(near-BOATMEN.stop)/(BOATMEN.look-BOATMEN.stop):b.pace
  const go=pick===null?0:room*Math.max(.2,Math.cos(Math.min(Math.abs(turn),1.5)))
  b.speed+=Math.max(-BOATMEN.accel*2*dt,Math.min(BOATMEN.accel*dt,go-b.speed))
  const nx=b.x+fx*b.speed*dt,nz=b.z+fz*b.speed*dt
  if(fits(nx,nz,b.hd)){b.x=nx;b.z=nz}else{b.speed*=.3;b.stuck+=dt}
}

export function keep(list,dt,p,want,opts){
  const out=list.filter(b=>Math.hypot(b.x-p.x,b.z-p.z)<BOATMEN.drop||b.hold>0).slice(0,Math.max(want,list.filter(b=>b.hold>0).length))
  if(out.length<want){const b=spawn(p,{...opts,taken:[...(opts.blockers??[]),...out]});if(b)out.push(b)}
  for(const b of out)paddle(b,dt,{...opts,blockers:[...(opts.blockers??[]),...out.filter(o=>o!==b)]})
  return out
}
