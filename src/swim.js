export const SWIM={surface:-1.05,float:-1.0,deep:-2.3,speed:2.2,fast:3.4,dive:1.9,sink:4,descend:1.7,rise:1.4,breath:15,refill:2.5,gasp:1.5,exit:-.05,climb:2.4}

export function newSwim(){return {under:false,breath:SWIM.breath,gasp:0}}

export function breathe(s,dt,dive){
  s.gasp=Math.max(0,s.gasp-dt)
  s.under=dive&&s.gasp===0&&s.breath>0
  if(s.under){
    s.breath=Math.max(0,s.breath-dt)
    if(s.breath===0){s.under=false;s.gasp=SWIM.gasp}
  }else s.breath=Math.min(SWIM.breath,s.breath+dt*SWIM.refill)
  return s
}
export function swimSpeed(s,run){return s.under?SWIM.dive:run?SWIM.fast:SWIM.speed}
export function swimFeet(s,feet,dt,bottom=-Infinity,steer=0){
  const top=SWIM.surface+SWIM.float
  if(s.under)return Math.max(bottom,Math.min(top,feet+(steer-SWIM.descend)*dt))
  if(feet>top)return Math.max(top,feet-SWIM.sink*dt)
  return Math.min(top,feet+SWIM.rise*dt)
}
