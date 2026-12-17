import {createMission} from './mission.js'
import {createMonitor} from './performance.js'
import {lamps,glow} from './lamps.js'
import {life,motion} from './life.js'
import {market} from './market.js'
import {time,scene,obstacles,landings,rect,PI,sin,cos,min,max,abs} from './craft.js'
import {camera,draw,canvas,resize,evening,follow} from './light.js'
import {harbour,town} from './town.js'
import {fleet,rock,boats} from './boats.js'
import {islands,canopy} from './grove.js'
import {sound,space,foot,plunge,cluck} from './sound.js'
import {land,onLand,floor,ground,WEST,NORTH,SOUTH,SEA} from './land.js'
import {Box3} from 'three'
import {STEP,REACH,topAt,blocked,support,ledge,climbTime,climbPose,solids} from './body.js'
import {SWIM,newSwim,breathe,swimSpeed,swimFeet} from './swim.js'
import {YARDS} from './kampung.js'
import {rng,newFlock,stepFlock,hens,place as perch} from './chickens.js'

const $=id=>document.getElementById(id),body=document.body
const clamp=(x,l,h)=>min(h,max(l,x))
const keys=new Set()
const eyes=camera.position,aim=camera.rotation
aim.order='YXZ'
const views=[[.24,1.61,9.39,-.282,.006],[10.31,1.61,-4.19,-.888,-.035],[17.2,10.51,17.38,.68,-.306]]
let mission
let late=true,fly=false,audio=true,drag=null,joy=null,stickX=0,stickY=0
let lastPlace=views[0],timer,footstep=0,stepSide=.18,pace=0
let feet=0,vy=0,climb=null,swim=null,hulls=[],flock=[],rigs=[]
const chance=rng(1511)
function note(message){
 $('note').textContent=message;$('note').style.opacity='1'
 clearTimeout(timer);timer=setTimeout(()=>$('note').style.opacity='0',1900)
}
function place(x,y,z,a,p=0){
 eyes.set(x,y,z);aim.set(p,a,0);pace=0
 feet=y-1.61;vy=0;climb=null;swim=null;body.classList.remove('swimming','under')
}
function mode(on){
 fly=on;$('fly').setAttribute('aria-pressed',String(on));body.classList.toggle('flying',on)
}
function startVolley(){
 resetKeys()
 mode(false)
 clearHint()
 $('note').style.opacity='0'
 place(.24,1.61,9.39,innerWidth<innerHeight?-.607:-.49,-.047)
 mission.reset(true)
 mission.tick(0)
}
function go(i=0){
 if(mission?.state){mission.reset(false);resetKeys()}
 const start=innerWidth<innerHeight?[.67,1.61,9.39,-.657,.022]:views[0]
 mode(i===2);place(...(i?views[i]:start));lastPlace=fly?start:views[i]
}
function flyMode(){
 if(mission.state)return
 if(!fly){
  lastPlace=[eyes.x,1.61,eyes.z,aim.y,aim.x]
  mode(true);note(body.classList.contains('touch')?'Free camera · ↑ ↓ height':'Free camera · Q down · E up')
 }else{
  mode(false);place(...lastPlace);note('On foot')
 }
}
function lighting(){
 late=!late;evening(late);glow(late,time.value);$('time').setAttribute('aria-pressed',String(late))
 note(late?'Golden hour':'Daylight')
}
function mute(){audio=!audio;sound(audio);$('mute').classList.toggle('off',!audio);note(audio?'Sound on':'Sound off')}
function look(dx,dy){
 aim.y-=dx;aim.x=clamp(aim.x-dy,-1.48,1.48)
}
function clearHint(){$('hint').style.opacity=0;$('touchhint').style.opacity=0}
let usingPad=false
function inputHints(pad){
 if(pad===usingPad)return
 usingPad=pad
 $('actionKey').textContent=pad?'A':'E'
 $('againKey').textContent=pad?'A':'V'
 $('leaveKey').textContent=pad?'B':'R'
 $('enter').querySelector('kbd').textContent=pad?'X':'V'
}
function engage(e){
 inputHints(false)
 if(e?.pointerType==='touch')body.classList.add('touch')
 if(audio&&e?.target?.closest?.('#mute')==null&&e?.code!=='KeyM')sound(true)
}
function resetKeys(){
 keys.clear();drag=joy=null;stickX=stickY=0;$('thumb').style.transform=''
}
function guide(){
 if($('guide').open)return $('guide').close()
 document.exitPointerLock?.();resetKeys();$('guide').showModal()
}
const monitor=createMonitor()
function quality(){
 const name=monitor.nextMode()
 resize(monitor.scale);mission.quality(monitor.scale)
 $('quality').textContent=name
 $('metrics').textContent='Measuring…'
 note('Quality · '+name)
}
function captions(){
 mission.captions=!mission.captions
 $('subtitles').checked=mission.captions
 note(mission.captions?'Sound captions on':'Sound captions off')
}
function metrics(){
 $('metrics').hidden=!$('metrics').hidden
 $('counter').checked=!$('metrics').hidden
}
function configure(){
 $('enter').onclick=startVolley
 $('use').onclick=mission.interact
 $('again').onclick=startVolley
 $('leave').onclick=()=>go()
 $('quality').onclick=quality
 $('counter').onchange=metrics
 $('subtitles').checked=mission.captions
 $('subtitles').onchange=captions
 document.addEventListener('visibilitychange',()=>{monitor.restart();last=0;resetKeys()})
 addEventListener('resize',monitor.restart)
 if(matchMedia('(pointer:coarse)').matches)body.classList.add('touch')
 if(!document.fullscreenEnabled)$('fullscreen').hidden=true
 $('home').onclick=()=>go()
 $('fly').onclick=flyMode
 $('leap').onpointerdown=e=>{e.preventDefault();leap()}
 $('mute').onclick=mute
 $('time').onclick=lighting
 $('help').onclick=guide
 $('close').onclick=guide
 $('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()}catch{note('Fullscreen unavailable')}
 }
 for(const b of document.querySelectorAll('button'))b.addEventListener('click',()=>b.blur())
 addEventListener('blur',resetKeys)
 addEventListener('pointerdown',engage,true)
 addEventListener('keydown',e=>{
  if(e.code.startsWith('Control')){keys.add(e.code);return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(e.code==='Slash')return guide()
  if($('guide').open)return
  engage(e)
  if(e.code==='KeyV')return startVolley()
  if(e.code==='KeyE'&&mission.state)return mission.interact()
  if(e.code==='Space'){e.preventDefault();return leap()}
  if(e.code==='KeyP')metrics()
 if(e.code==='KeyC')captions()
  if(e.code==='KeyG')quality()
  if(e.code==='KeyF')flyMode()
  if(e.code==='KeyH')body.classList.toggle('clean')
  if(e.code==='KeyM')mute()
  if(e.code==='KeyT')lighting()
  if(e.code==='KeyR')go()
  if(!mission.state&&/^Digit[123]$/.test(e.code))go(Number(e.code.slice(-1))-1)
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 canvas.onpointerdown=e=>{
  if(mission.done)return
  if(document.pointerLockElement||drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId||document.pointerLockElement)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  const sensitivity=e.pointerType==='touch'?2.77/innerHeight:.004
  drag.d+=abs(dx)+abs(dy);drag.x=e.clientX;drag.y=e.clientY
  look(dx*sensitivity,dy*sensitivity)
 }
 canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.d<4&&e.pointerType==='mouse'){
   try{canvas.requestPointerLock?.()?.catch(()=>note('Drag to look around'))}catch{note('Drag to look around')}
  }
  drag=null
 }
 canvas.onlostpointercapture=()=>{drag=null}
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)note('Esc to release mouse')})
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX*.0023,e.movementY*.0023)})
 $('stick').onpointerdown=e=>{
  joy=e.pointerId;$('stick').setPointerCapture(joy);$('stick').onpointermove(e)
 }
 $('stick').onpointermove=e=>{
  if(e.pointerId!==joy)return
  const r=$('stick').getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5
  const d=max(38,Math.hypot(x,y))
  stickX=x/d;stickY=-y/d;$('thumb').style.transform='translate('+stickX*32+'px,'+(-stickY*32)+'px)'
 }
 $('stick').onlostpointercapture=()=>{joy=null;stickX=stickY=0;$('thumb').style.transform=''}
 for(const [id,key] of [['down','KeyQ'],['up','KeyE']]){
  $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);keys.add(key)}
  $(id).onlostpointercapture=()=>keys.delete(key)
 }
}
const hits=(x,z,r,o)=>x>=o[0]-r&&z>=o[1]-r&&x<=o[2]+r&&z<=o[3]+r
const footing=(x,z)=>landings.some(o=>hits(x,z,0,o))||onLand(x,z)
const standing=(x,z,f)=>support(x,z,f,footing(x,z)?floor(x,z):-Infinity)
function walkable(x,z,f=feet){
 if(mission?.blocks(x,z))return false
 for(const [dx,dz] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]])if(!footing(x+dx,z+dz)&&topAt(x+dx,z+dz,f)===-Infinity)return false
 const next=standing(x,z,f)
 if(next>f+STEP)return false
 return !obstacles.some(o=>hits(x,z,.19,o))&&!blocked(x,z,max(f,next))
}
function swimmable(x,z){
 if(x<WEST+1||x>44||z<NORTH+1||z>SOUTH-1||footing(x,z)||topAt(x,z,SWIM.surface+1)>-Infinity)return false
 if(hulls.some(o=>hits(x,z,.25,o))||abs(abs(z)-51)<6.3&&x>-58&&x<50)return false
 return ground(x,z)<SWIM.surface-.25
}
const ahead=d=>[eyes.x-sin(aim.y)*d,eyes.z-cos(aim.y)*d]
function startClimb(to,out=false){
 climb={t:0,dur:climbTime(to.y-feet),from:{x:eyes.x,y:feet,z:eyes.z},to,out};vy=0
}
function leap(){
 if(fly||climb||mission.done)return
 if(swim){
  for(const d of [.6,1,1.4]){
   const [x,z]=ahead(d),top=standing(x,z,feet+SWIM.climb+1.2)
   if((footing(x,z)||topAt(x,z,feet+SWIM.climb+1.2)>-Infinity)&&top-feet<=SWIM.climb+1.2&&!blocked(x,z,top))return startClimb({x,y:top,z},true)
  }
  return
 }
 const t=ledge(eyes.x,eyes.z,aim.y,feet)
 if(t)return startClimb(t)
 const [wx,wz]=ahead(1.1)
 if(swimmable(wx,wz)){eyes.x=wx;eyes.z=wz;swim=newSwim();body.classList.add('swimming');plunge();return}
 if(vy===0)vy=4.6
}
function swimMove(dt,dx,dz,run,dive){
 breathe(swim,dt,dive)
 const k=swimSpeed(swim,run)/(run?4.3:2.32)
 let moved=0
 for(const [mx,mz] of [[dx*k,0],[0,dz*k]]){
  if(!mx&&!mz)continue
  const x=eyes.x+mx,z=eyes.z+mz
  if(swimmable(x,z)){eyes.x=x;eyes.z=z;moved+=mx*mx+mz*mz;continue}
  if(!swim.under&&footing(x,z)&&standing(x,z,feet+3)<=SWIM.exit&&walkable(x,z,standing(x,z,feet+3))){
   eyes.x=x;eyes.z=z;feet=standing(x,z,feet+3);swim=null;body.classList.remove('swimming','under');$('breath').hidden=true;return
  }
 }
 feet=swimFeet(swim,feet,dt)
 feet=max(feet,ground(eyes.x,eyes.z)+.05)
 pace+=Math.sqrt(moved)
 eyes.y=feet+1.61+.035*sin(time.value*2.1)
 body.classList.toggle('under',eyes.y<SWIM.surface)
 $('breath').hidden=swim.breath>=SWIM.breath
 $('breath').firstElementChild.style.transform='scaleX('+(swim.breath/SWIM.breath)+')'
}
let wasY=false,wasB=false,wasA=false,wasX=false
function move(dt){
 if($('guide').open)return
 const pressed=k=>+keys.has(k)
 let x=pressed('KeyD')-pressed('KeyA')+stickX
 let z=pressed('KeyW')-pressed('KeyS')+stickY
 let y=pressed('KeyE')-pressed('KeyQ')
 let run=pressed('ShiftLeft')||pressed('ShiftRight')
 look((pressed('ArrowRight')-pressed('ArrowLeft'))*dt*1.85,(pressed('ArrowDown')-pressed('ArrowUp'))*dt*1.55)
 const pad=navigator.getGamepads?.()?.find(g=>g&&g.mapping==='standard')
 if(pad){
  const axis=i=>Math.sign(pad.axes[i])*max(0,abs(pad.axes[i])-.165)/.835
  const down=i=>pad.buttons[i]?.pressed
  x+=axis(0);z-=axis(1);look(axis(2)*dt*2.21,axis(3)*dt*1.78)
  y+=Number(!!down(5))-Number(!!down(4))
  run=run||down(7)
  if(down(2)||down(0)||down(1)||axis(0)||axis(1))inputHints(true)
  if(down(2)&&!wasX)startVolley()
  if(down(0)&&!wasA)mission.done?startVolley():mission.state&&!$('use').hidden?mission.interact():leap()
  wasX=down(2);wasA=down(0)
  if(down(3)&&!wasY)flyMode()
  if(down(1)&&!wasB)go()
  wasY=down(3);wasB=down(1)
 }else if(usingPad){
  inputHints(false);wasX=wasY=wasA=wasB=false
 }
 if(mission.done)return
 const l=max(1,Math.hypot(x,z)),v=dt*(run?4.3:2.32)*(fly?1.77:1)/l
 const dx=(cos(aim.y)*x-sin(aim.y)*z)*v,dz=(-sin(aim.y)*x-cos(aim.y)*z)*v
 if(x||z||y)clearHint()
 if(fly){
  eyes.x=clamp(eyes.x+dx,WEST,SEA);eyes.z=clamp(eyes.z+dz,NORTH,SOUTH);eyes.y=clamp(eyes.y+y*v,floor(eyes.x,eyes.z)>0?floor(eyes.x,eyes.z)+.5:.28,40)
 }else{
  if(climb){
   climb.t+=dt
   const q=climbPose(climb.from,climb.to,climb.t,climb.dur)
   eyes.x=q.x;eyes.z=q.z;feet=q.y;eyes.y=feet+1.61
   if(climb.t>=climb.dur){if(climb.out){swim=null;body.classList.remove('swimming','under');$('breath').hidden=true}climb=null}
   space(eyes.x);return
  }
  if(swim){swimMove(dt,dx,dz,run,pressed('ControlLeft')||pressed('ControlRight')||pressed('KeyQ')||!!pad?.buttons[4]?.pressed);space(eyes.x);return}
  let moved=0
  if(dx&&walkable(eyes.x+dx,eyes.z)){eyes.x+=dx;moved+=dx*dx}
  if(dz&&walkable(eyes.x,eyes.z+dz)){eyes.z+=dz;moved+=dz*dz}
  pace+=Math.sqrt(moved);footstep+=Math.sqrt(moved)
  if(footstep>.89&&vy===0){foot(stepSide);stepSide*=-1;footstep=0}
  const s=standing(eyes.x,eyes.z,feet)
  if(vy>0||feet-s>STEP){
   vy-=20*dt;feet+=vy*dt
   if(feet<=s){feet=s;vy=0}
   if(s===-Infinity&&feet<=SWIM.surface+SWIM.float+.4){swim=newSwim();body.classList.add('swimming');plunge()}
  }else{feet=s;vy=0}
  const target=feet+1.61+(moved?.026*sin(pace*7.06):0)
  eyes.y=abs(target-eyes.y)>.6?target:eyes.y+(target-eyes.y)*min(1,dt*15)
 }
 space(eyes.x)
}
let last=0
function simulate(dt){
 const step=$('guide').open||document.hidden?0:dt
 time.value+=step
 move(step)
 stepFlock(flock,step,fly?null:{x:eyes.x,z:eyes.z},(x,z)=>onLand(x,z)&&!blocked(x,z,floor(x,z))&&!obstacles.some(o=>hits(x,z,.1,o)),chance,h=>cluck(h.x-eyes.x))
 perch(rigs,flock,floor)
 rock(time.value)
 mission.tick(step)
 const raid=mission.state?.seconds??null
 motion(raid??time.value,raid)
 glow(late,time.value)
}
function frame(t){
 const ms=last?t-last:0;last=t
 const dt=min(.075,ms*.001)
 simulate(dt)
 follow(eyes.x,eyes.z)
 draw()
 const report=!document.hidden&&monitor.update(ms)
 if(report){
  if(report.changed){resize(monitor.scale);mission.quality(monitor.scale)}
  $('metrics').textContent=report.changed?'Adjusting…':
   report.fps.toFixed(1)+' FPS  ·  p95 '+report.p95.toFixed(1)+' ms\n'+
   canvas.width+'×'+canvas.height+'  ·  '+monitor.name+' '+Math.round(monitor.scale*100)+'%'
 }
 requestAnimationFrame(frame)
}
function build(){
 harbour();town();islands();market()
 const sampan=fleet()
 life();lamps();canopy()
 mission=createMission(sampan)
 land()
 hulls=boats.map(([g])=>{const b=new Box3().setFromObject(g);return [b.min.x,b.min.z,b.max.x,b.max.z]})
 flock=newFlock(YARDS,3,chance);rigs=hens(flock);perch(rigs,flock,floor)
 for(const [x,z] of [[1.8,-22.85],[-13,-7],[-16,6],[-14,20],[-2.76,1.8],[2.53,-14.41],[2.55,-6.36],[2.68,2.57],[2.48,15.28]])rect(x,z,.28,.28)
 configure();evening(late);glow(late,0);go();rock(0);motion(0);draw()
 window.ready=true
 if(window.still){
  $('loading').remove()
  window.view=(...args)=>{place(...args);follow(eyes.x,eyes.z);draw()}
  window.debug={mission,sampan,simulate,evening,move,eyes,walkable,go,frame,canvas,draw,scene,floor,standing,leap,swimmable,flock,solids,body:()=>({feet,vy,climb,swim})}
 }else{
  $('loading').style.opacity=0;setTimeout(()=>$('loading').remove(),650)
  requestAnimationFrame(frame)
 }
}
requestAnimationFrame(build)
