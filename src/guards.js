export const BRAIN={suspiciousAt:.25,alertAt:1,suspiciousCooldown:4,loseSight:3,searchTime:8}
export const SIGHT={cone:.87,day:20,night:9,lit:14,crouch:.55,rise:1.6,fall:.35,hear:9,shout:22,close:1.4}
export const MAX_HP=3,GUARD_HP=3
export const ROLL={dur:.55,iframes:.4,speed:7.5,cd:.3}
export const PARRY={win:.3,cd:.45}
export const STRIKE={reach:1.9,cd:.45,arc:1.2}
export const GUARD_ATK={reach:2.1,windup:.65,recover:.5,cdMin:1.1,cdRand:.8}
export const STAGGER=1.8,FLINCH=.35,REGEN={delay:5,step:3},TAKEDOWN={reach:1.7,behind:2.1}
export const PACE={walk:1.3,run:3.9,look:2.2}

export function newGuard(route,random,offset=0){
  const [x,z]=route[0]
  return {route,next:1,dir:1,x,z,yaw:0,hp:GUARD_HP,brain:{state:'patrol',timer:0},meter:0,seen:null,down:false,
    atk:{phase:'idle',t:0,cd:1+random()*GUARD_ATK.cdRand},stagger:0,poise:0,phase:offset}
}

export function stepBrain(b,s,dt){
  if(s.meter>=BRAIN.alertAt)return b.state==='alert'?{...b,timer:0}:{state:'alert',timer:0}
  switch(b.state){
    case 'patrol':return s.meter>=BRAIN.suspiciousAt||s.heard?{state:'suspicious',timer:0}:b
    case 'suspicious':{
      if(s.sees||s.meter>=BRAIN.suspiciousAt||s.heard)return {...b,timer:0}
      const timer=b.timer+dt
      return timer>=BRAIN.suspiciousCooldown?{state:'patrol',timer:0}:{...b,timer}
    }
    case 'alert':{
      if(s.sees)return {...b,timer:0}
      const timer=b.timer+dt
      return timer>=BRAIN.loseSight?{state:'search',timer:0}:{...b,timer}
    }
    case 'search':{
      if(s.heard||s.sees&&s.meter>=BRAIN.suspiciousAt)return {state:'suspicious',timer:0}
      const timer=b.timer+dt
      return timer>=BRAIN.searchTime?{state:'patrol',timer:0}:{...b,timer}
    }
  }
  return b
}

export function sightRange({night,lit,crouch}){
  const base=night?(lit?SIGHT.lit:SIGHT.night):SIGHT.day
  return base*(crouch?SIGHT.crouch:1)
}
export function inView(g,p,range,clear=()=>true){
  const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)
  if(d>range)return false
  if(d<SIGHT.close)return true
  const dot=(Math.sin(g.yaw)*dx+Math.cos(g.yaw)*dz)/d
  return dot>Math.cos(SIGHT.cone)&&clear(g,p)
}

export function sense(g,p,dt,{range,clear,noise=0}){
  const sees=!p.hidden&&inView(g,p,range,clear)
  const d=Math.hypot(p.x-g.x,p.z-g.z)
  if(sees)g.meter=Math.min(1.2,g.meter+dt*SIGHT.rise*(1.15-d/range)*(g.brain.state==='patrol'?1:1.8))
  else g.meter=Math.max(0,g.meter-dt*SIGHT.fall)
  const heard=noise>0&&d<noise
  if(sees)g.seen={x:p.x,z:p.z}
  else if(heard)g.seen={x:p.x,z:p.z}
  g.brain=stepBrain(g.brain,{meter:g.meter,sees,heard},dt)
  return {sees,heard}
}

export function behind(g,p){
  const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz)
  if(d>TAKEDOWN.reach||d<1e-6)return false
  const dot=(Math.sin(g.yaw)*dx+Math.cos(g.yaw)*dz)/d
  return dot<Math.cos(TAKEDOWN.behind)&&g.brain.state!=='alert'&&!g.down
}

export function swing(g,dt,dist,random){
  const a=g.atk
  if(g.stagger>0){g.stagger=Math.max(0,g.stagger-dt);a.phase='idle';return null}
  a.t+=dt
  if(a.phase==='idle'){
    a.cd-=dt
    if(a.cd<=0&&dist<GUARD_ATK.reach+.4){a.phase='windup';a.t=0}
    return null
  }
  if(a.phase==='windup'&&a.t>=GUARD_ATK.windup){a.phase='recover';a.t=0;return dist<=GUARD_ATK.reach?'land':'miss'}
  if(a.phase==='recover'&&a.t>=GUARD_ATK.recover){a.phase='idle';a.t=0;a.cd=GUARD_ATK.cdMin+random()*GUARD_ATK.cdRand}
  return null
}

export function newFighter(){return {hp:MAX_HP,roll:0,rollCd:0,parry:0,parryCd:0,strike:0,since:99,regen:0}}
export function tickFighter(f,dt){
  f.roll=Math.max(0,f.roll-dt);f.rollCd=Math.max(0,f.rollCd-dt)
  f.parry=Math.max(0,f.parry-dt);f.parryCd=Math.max(0,f.parryCd-dt)
  f.strike=Math.max(0,f.strike-dt);f.since+=dt
  if(f.hp<MAX_HP&&f.since>REGEN.delay){f.regen+=dt;if(f.regen>=REGEN.step){f.regen=0;f.hp++}}
}
export function startRoll(f){if(f.rollCd>0||f.roll>0)return false;f.roll=ROLL.dur;f.rollCd=ROLL.dur+ROLL.cd;return true}
export function startParry(f){if(f.parryCd>0)return false;f.parry=PARRY.win;f.parryCd=PARRY.win+PARRY.cd;return true}
export function struck(f,g){
  if(f.roll>ROLL.dur-ROLL.iframes)return 'dodged'
  if(f.parry>0){g.stagger=STAGGER;f.parry=0;f.parryCd=0;return 'parried'}
  f.hp=Math.max(0,f.hp-1);f.since=0;f.regen=0
  return f.hp?'hit':'beaten'
}
export function hitGuard(f,g){
  if(f.strike>0)return null
  f.strike=STRIKE.cd
  if(g.stagger>0){g.hp=0;g.down=true;return 'down'}
  g.hp--
  if(g.poise<=0&&g.atk.phase==='windup'){g.atk.phase='idle';g.atk.cd=FLINCH;g.poise=1.5}
  if(g.hp<=0){g.down=true;return 'down'}
  g.brain={state:'alert',timer:0};g.meter=Math.max(g.meter,BRAIN.alertAt)
  return 'hit'
}
export const STONE={speed:13,lift:.35,hear:16,carry:3,refill:20,g:20}
export function hear(g,x,z,range=STONE.hear){
  if(g.down||g.brain.state==='alert')return false
  if(Math.hypot(x-g.x,z-g.z)>range)return false
  g.brain={state:'suspicious',timer:0};g.seen={x,z};g.meter=Math.max(g.meter,.3)
  return true
}
export function flight(p,v,dt){
  p.x+=v.x*dt;p.y+=v.y*dt;p.z+=v.z*dt;v.y-=STONE.g*dt
}
