export const STREET={first:[40,70],every:[150,270],pay:{thief:15,child:12,toll:20},toll:{time:55,hear:16},
  thief:{pace:4.9,tired:3.1,tire:14,reach:1.6,lost:60},
  child:{walk:1.7,hurry:3.4,gap:2.2,wait:35,home:6,from:50,to:140}}
export const ESCAPE=[[-56,-7.5],[-43,-7.5],[-41,-12],[-40,-14],[-36,-40],[-40,-70],[-45,-95],[-45,-140]]
export const MARKET=[-51,-7.5]

const span=([a,b],r)=>a+(b-a)*r()
export function newStreet(random){return {wait:span(STREET.first,random),ev:null}}

function along(ev,d){
  while(d>0&&ev.leg<ESCAPE.length-1){
    const [x,z]=ESCAPE[ev.leg+1],l=Math.hypot(x-ev.x,z-ev.z)
    if(l<=d){ev.x=x;ev.z=z;ev.leg++;d-=l}else{ev.x+=(x-ev.x)/l*d;ev.z+=(z-ev.z)/l*d;d=0}
  }
}

export function startThief(trader){
  return {kind:'thief',phase:'run',x:ESCAPE[0][0],z:ESCAPE[0][1],leg:0,t:0,trader}
}
export function startChild(at,home){
  return {kind:'child',phase:'lost',x:at[0],z:at[1],home,t:0}
}

export function stepStreet(s,dt,{player,day,random,homes,spot,ok}){
  const ev=s.ev
  if(!ev){
    if(!day)return null
    s.wait-=dt
    if(s.wait>0)return null
    s.wait=span(STREET.every,random)
    if(Math.hypot(player.x-MARKET[0],player.z-MARKET[1])<30){
      const r=random()
      if(r<.4){s.ev=startThief('rempah');return 'thief'}
      if(r<.75){s.ev={kind:'toll',phase:'bully',t:0,x:-49,z:-7.2};return 'toll'}
    }
    const at=spot(player)
    const far=at&&homes.filter(h=>{const d=Math.hypot(h[0]-at[0],h[1]-at[1]);return d>STREET.child.from&&d<STREET.child.to})
    if(far?.length){s.ev=startChild(at,far[Math.floor(random()*far.length)]);return 'child'}
    return null
  }
  ev.t+=dt
  const d=Math.hypot(player.x-ev.x,player.z-ev.z)
  if(ev.kind==='thief'){
    if(ev.phase!=='run')return null
    if(d<STREET.thief.reach){ev.phase='goods';return 'caught'}
    along(ev,(ev.t>STREET.thief.tire?STREET.thief.tired:STREET.thief.pace)*dt)
    if(d>STREET.thief.lost||ev.leg>=ESCAPE.length-1){s.ev=null;return 'away'}
    return null
  }
  if(ev.kind==='toll'){
    if(ev.phase==='bully'&&ev.t>STREET.toll.time){s.ev=null;return 'paid'}
    if(ev.phase==='freed'&&ev.t>STREET.toll.time+60){s.ev=null;return null}
    return null
  }
  if(ev.phase==='follow'){
    const toHome=Math.hypot(ev.home[0]-ev.x,ev.home[1]-ev.z)
    if(toHome<STREET.child.home){ev.phase='home';return 'home'}
    if(d>STREET.child.wait)return null
    if(d>STREET.child.gap){
      const v=(d>6?STREET.child.hurry:STREET.child.walk)*dt,x=ev.x+(player.x-ev.x)/d*v,z=ev.z+(player.z-ev.z)/d*v
      if(ok(x,z)){ev.x=x;ev.z=z}
    }
  }
  if(ev.phase==='lost'&&d>90){s.ev=null;return 'gone'}
  return null
}

export function distract(s,x,z){
  const ev=s.ev
  if(ev?.kind!=='toll'||ev.phase!=='bully')return false
  const d=Math.hypot(x-ev.x,z-ev.z)
  if(d>STREET.toll.hear)return false
  ev.phase='freed';ev.t=0;ev.noise=[x,z];return true
}
export function settle(s){
  const ev=s.ev
  if(!ev)return 0
  if(ev.kind==='toll'&&ev.phase==='freed'){s.ev=null;return STREET.pay.toll}
  if(ev.kind==='thief'&&ev.phase==='goods'){s.ev=null;return STREET.pay.thief}
  if(ev.kind==='child'&&ev.phase==='lost'){ev.phase='follow';return 0}
  if(ev.kind==='child'&&ev.phase==='home'){s.ev=null;return STREET.pay.child}
  return 0
}
export const STREET_NAME={thief:'Thief!',child:'A lost boy',toll:'A toll'}
export const STREET_GOAL={bully:'Draw the soldiers off: throw a stone (X) near them.',freed:'Find the rice seller now it is safe.',run:'Chase the thief.',goods:'Take the goods back to the spice seller.',lost:'A boy is lost. Speak to him.',follow:'Walk the boy home to his mother. Do not get too far ahead.',home:'Speak to the boy’s mother.'}
export const STREET_NOTE={toll:'Soldiers are squeezing the rice seller for a toll',paid:'The soldiers took their toll and moved on',thief:'Thief! Someone is running from the spice stall',caught:'Thief caught. Take the goods back to the spice seller',away:'The thief got away',child:'Somewhere near, a child is crying',home:'Home at last. Speak to his mother',gone:'A neighbour takes the boy home'}
