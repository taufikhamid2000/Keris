import {dress} from './traveller.js'
import {createMission} from './mission.js'
import {createMonitor} from './performance.js'
import {lamps,glow} from './lamps.js'
import {life,motion,figure,townsfolk,routes,crowd} from './life.js'
import {market} from './market.js'
import {time,scene,obstacles,landings,rect,PI,sin,cos,min,max,abs} from './craft.js'
import {camera,draw,canvas,resize,evening,follow,daylight} from './light.js'
import {phases,HOUR,nextPhase,phaseName,newWeather,stepWeather,restUntil,rainfall} from './weather.js'
import {PointLight,Mesh,SphereGeometry,MeshBasicMaterial,MeshStandardMaterial,BoxGeometry,CylinderGeometry,Group} from 'three'
import {harbour,town} from './town.js'
import {fleet,rock,boats,dinghy,trader,crafts,deckTiles} from './boats.js'
import {ITEMS,rows,buy,sell,meal,stow,packed,SADDLE,load as carried} from './dagang.js'
import {BOATMEN,NAMES as BOAT_NAMES,keep as keepBoatmen} from './boatmen.js'
import {BOAT,LAUNCH,FISH,row,ends,newCast,stepCast,biting} from './rowing.js'
import {createFauna} from './fauna.js'
import {createSplash} from './splash.js'
import {createSeabed,WRECKS} from './seabed.js'
import {SPECIES,waterAt,hook,newReel,reel,record} from './ikan.js'
import {STONE,hear,flight,MAX_HP,STRIKE,ROLL,SIGHT,sightRange,behind,newFighter,tickFighter,startRoll,startParry,struck,hitGuard} from './guards.js'
import {createPatrols} from './patrols.js'
import {islands,canopy} from './grove.js'
import {sound,space,foot,plunge,cluck,shower,beduk,azan} from './sound.js'
import {newLog,dialogue,apply as applyJob,seek,goal,part,current,FIND} from './kenalan.js'
import {newStreet,stepStreet,settle,distract,STREET_NAME,STREET_GOAL,STREET_NOTE} from './street.js'
import {save,load,wipe,prefs,keepPrefs} from './save.js'
import {t,getLang,setLang,translate} from './words.js'
import {PAD,ACTIONS,KEY_LABEL,MOUSE,TOUCH_LABEL,glyphs,button as padButton} from './controls.js'
import {TOOLS,PEPPER,TORCH,CALL,nextTool,blind,newWind,WIND,breathe as pant,burning,burn,approach} from './tools.js'
import {paint,draw as drawMap,PLACES,location as mapLocation,bearing} from './map.js'
import {createTownLife,praying} from './townlife.js'
import {land,onLand,floor,ground,inland,WEST,NORTH,SOUTH,SEA,PADDOCK,SHRINE,ROUTES} from './land.js'
import {Box3} from 'three'
import {STEP,REACH,topAt,blocked,support,ledge,climbTime,climbPose,solids,solidAt,solid,HANG,edgeAhead,shimmy,leapTo,topRoom,dropGrip} from './body.js'
import {SWIM,newSwim,breathe,swimSpeed,swimFeet} from './swim.js'
import {YARDS,HOUSES,frame as homeFrame} from './kampung.js'
import {SHOP,shopShut,HOMES,household,routine,barred,lamplit,inside as inHome,door as doorOf,spots as homeSpots,loot as lootHome,stir} from './homes.js'
import {rng,newFlock,stepFlock,hens,place as perch} from './chickens.js'
import {HORSE,GAJAH,newHerd,steer,roam,footprint,nearest,rigs as horseRigs,pose as horsePose} from './horses.js'
import {FOLK,TALK,listener,chat,next,toward} from './talk.js'

const $=id=>document.getElementById(id),body=document.body
const clamp=(x,l,h)=>min(h,max(l,x))
const keys=new Set()
const eyes=camera.position,aim=camera.rotation
aim.order='YXZ'
const views=[[.24,1.61,9.39,-.282,.006],[10.31,1.61,-4.19,-.888,-.035],[17.2,10.51,17.38,.68,-.306]]
let mission
let hour=17.5,weather=newWeather(),drops=null,fly=false,audio=true,drag=null,joy=null,stickX=0,stickY=0
let lastPlace=views[0],timer,footstep=0,stepSide=.18,pace=0
let feet=0,vy=0,climb=null,swim=null,hulls=[],flock=[],rigs=[]
const lantern=new PointLight(0xffb066,0,18,1.1)
scene.add(lantern)
let stones=STONE.carry,stoneT=0,pebble=null,mapBase=null,saved=0,resetting=false
const rock3=new Mesh(new SphereGeometry(.06,6,5),new MeshBasicMaterial({color:0x8a8070}));rock3.visible=false;scene.add(rock3)
let tool='batu',lamp=true,mine=null,called=null,torches=[],wind=newWind(),puffT=0,settings=prefs()
const flame=new Mesh(new SphereGeometry(.11,8,6),new MeshBasicMaterial({color:0xffa040}));flame.visible=false;scene.add(flame)
const torchLight=new PointLight(0xff9a40,0,16,1.2);scene.add(torchLight)
const puff=new Mesh(new SphereGeometry(1,12,8),new MeshBasicMaterial({color:0xc8823a,transparent:true,opacity:.5,depthWrite:false}));puff.visible=false;scene.add(puff)
let patrols=null,fighter=newFighter(),crouch=false,rollDir=null,hurt=0
let sampans=[],rowing=null,cast=null,fauna=null
const bobber=new Mesh(new SphereGeometry(.07,8,6),new MeshBasicMaterial({color:0xc8322a}))
bobber.visible=false;scene.add(bobber)
let log=newLog(),street=null,townlife=null,lastPrayer=null,jobText=''
let gear,stride=0,third=false,me=null,riding=null,herd=[],steeds=[],folk=[],talking=null,offer=null,heading=0,turned=0,lift=0
const chance=rng(1511),tide=rng(1512)
let hang=null,hangPull=0,hangPhase=0,shopFront=null,homes=[],homeT=0,family=[],lampPool=[],forcing=null,seabed=null,reeling=null,reelHold=false,reelPad=false,reelTouch=false,shipTiles=[],bodyPitch=0,shop=null,boatmen=[],boatRigs=[],splash=null,dive=null,stroke=0,stroking=0,lean=0,rippleT=0
function note(message){
 $('note').textContent=message;$('note').style.opacity='1'
 clearTimeout(timer);timer=setTimeout(()=>$('note').style.opacity='0',1900)
}
function place(x,y,z,a,p=0){
 eyes.set(x,y,z);aim.set(p,a,0);pace=0;stride=0;heading=turned=a+PI
 feet=y-1.61;vy=0;climb=null;swim=null;dive=null;hang=null;body.classList.remove('swimming','under')
 if(riding){riding.rider=false;riding.speed=0;riding=null;lift=0}
 rowing=null;cast=null;bobber.visible=false;rollDir=null
 hush()
}
function hush(){
 if(talking)talking.who.p.talk=null
 talking=null;$('talk').hidden=true
}
function say(){
 if(!talking)return hush()
 $('who').textContent=t(talking.who.name);$('said').textContent=t(talking.lines[talking.line]);$('talk').hidden=false
}
function mount(h){
 hush()
 riding=h;h.rider=true;h.wind??=newWind('horse');if(h.spec!==GAJAH)mine=h;if(called?.h===h)called=null;h.goal=null;eyes.x=h.x;eyes.z=h.z;feet=floor(h.x,h.z);vy=0;lift=0;climb=null
 aim.y=h.a+PI
 note(t(h.spec===GAJAH?'On the royal elephant · Shift goes faster · E gets down':'Riding · Shift goes faster · E gets down'))
}
function dismount(){
 const h=riding,K=h.spec,f=floor(h.x,h.z),sx=cos(h.a),sz=-sin(h.a),fx=sin(h.a),fz=cos(h.a),w=K.side+.8,l=K.length+.9
 for(const [ox,oz] of [[sx*w,sz*w],[-sx*w,-sz*w],[-fx*l,-fz*l],[fx*l,fz*l]]){
  const x=h.x+ox,z=h.z+oz
  if(walkable(x,z,f)){
   h.rider=false;h.speed=0;h.pen=null;h.graze=Infinity;riding=null;lift=0;vy=0
   eyes.x=x;eyes.z=z;feet=standing(x,z,f);eyes.y=feet+1.61
   return
  }
 }
 note(t('No room to get down here'))
}
function board(b){
 if(b.harbour)hulls[b.harbour.hull]=[1e9,1e9,1e9,1e9]
 if(b.harbour&&!b.loose){
  b.loose=true
  const i=boats.findIndex(e=>e[0]===b.g);if(i>=0)boats.splice(i,1)
  b.g.rotation.x=0
 }
 hush();rowing=b;b.speed=0;swim=null;climb=null;vy=0;body.classList.remove('swimming','under');$('breath').hidden=true
 aim.y=b.hd;note(t('Rowing · W forward, A and D turn · E steps ashore'))
}
function shore(){
 const b=rowing
 for(const d of [1.6,2.2,3,3.8])for(let k=0;k<12;k++){
  const a=b.hd+k*PI/6,x=b.x-sin(a)*d,z=b.z-cos(a)*d
  if(footing(x,z)&&floor(x,z)<=1.4&&walkable(x,z,floor(x,z)))return [x,z]
 }
 return null
}
function ashore(){
 const at=shore()
 if(!at)return note(t('Row closer to the shore'))
 rowing.speed=0;rowing=null;cast=null;bobber.visible=false
 eyes.x=at[0];eyes.z=at[1];feet=standing(at[0],at[1],floor(at[0],at[1]));eyes.y=feet+1.61
}
function water(){
 const [x,z]=ahead(4.2)
 return swimmable(x,z)?[x,z]:null
}
function fish(){
 if(reeling)return
 if(!cast){
  const at=water()
  cast=newCast(chance,!!rowing);cast.at=at;bobber.position.set(at[0],SWIM.surface+.03,at[1]);bobber.visible=true
  return note(t('Line cast · wait for a bite'))
 }
 if(biting(cast)){
  const [x,z]=cast.at
  reeling=newReel(hook(waterAt(inland(x,z)<0,ground(x,z)),chance),chance);reelHold=true
  $('reel').hidden=false
  return note(t('Fish on! Hold E to reel in · ease off when the line strains'))
 }
 note(t('You reel in'))
 cast=null;bobber.visible=false
}
function landFish(dt){
 if(!reeling)return
 const out=reel(reeling,dt,reelHold||reelPad||reelTouch)
 $('reelLine').style.transform='scaleX('+clamp(reeling.p,0,1)+')'
 $('reelStrain').style.transform='scaleX('+clamp(reeling.tension,0,1)+')'
 $('reel').classList.toggle('strain',reeling.tension>.7)
 const [bx,bz]=cast.at,k=1-clamp(reeling.p,0,1),[ox,oz]=[eyes.x,eyes.z]
 bobber.position.set(ox+(bx-ox)*k,SWIM.surface-.05+.05*sin(time.value*25),oz+(bz-oz)*k)
 if(!out)return
 const f=reeling.fish
 if(out==='landed'){
  if(f.big)log.bag.ikan_besar=(log.bag.ikan_besar??0)+1;else log.bag.ikan++
  const first=record(log.catches??={},f)
  note(t(first?'{fish}, {kg} kg · a new kind!':'{fish}, {kg} kg',{fish:t(f.name),kg:f.kg.toFixed(1)}))
 }else note(t(out==='snap'?'The line snaps!':'It slipped the hook'))
 reeling=null;cast=null;bobber.visible=false;$('reel').hidden=true;hud()
}
function catchBook(){
 const book=log.catches??{},kinds=SPECIES.filter(s=>s.id in book)
 $('catchBook').textContent=t('Fish caught: {n} of {of} kinds',{n:kinds.length,of:SPECIES.length})+(kinds.length?' · '+kinds.map(s=>t(s.name)+' '+book[s.id].toFixed(1)+' kg').join(', '):'')
}
function moor(){for(const b of sampans){if(b.harbour&&!b.loose)continue;b.g.position.set(b.x,BOAT.y+.05*sin(time.value*1.2+b.p),b.z);b.g.rotation.y=b.hd+PI/2;b.g.rotation.z=.03*sin(time.value+b.p)}}
function rowBoat(dt,turn,push,run){
 const b=rowing,[mx,mz]=row(b,turn,push,run,dt)
 if(ends(b,b.x+mx,b.z+mz).every(([px,pz])=>swimmable(px,pz))){b.x+=mx;b.z+=mz}else b.speed*=-.2
 eyes.x=b.x;eyes.z=b.z;feet=BOAT.y+.5;eyes.y=BOAT.y+BOAT.eye+.04*sin(time.value*1.3)
 pace+=abs(b.speed)*dt
}
function bitten(){
 if(!swim)return
 for(let r=2;r<16;r++)for(let k=0;k<16;k++){
  const x=eyes.x+cos(k*PI/8)*r,z=eyes.z+sin(k*PI/8)*r
  if(footing(x,z)&&walkable(x,z,floor(x,z))){
   swim=null;body.classList.remove('swimming','under');$('breath').hidden=true
   eyes.x=x;eyes.z=z;feet=standing(x,z,floor(x,z));eyes.y=feet+1.61
   return note(t('A crocodile! You scramble out of the river'))
  }
 }
}
function foes(){return patrols?.guards.filter(g=>!g.down)??[]}
function fighting(){return foes().some(g=>g.brain.state==='alert'&&Math.hypot(g.x-eyes.x,g.z-eyes.z)<25)}
function armed(){return !fly&&!mission.state&&!mission.done&&!riding&&!rowing&&!swim&&!climb}
function strike(){
 if(!armed()||fighter.strike>0)return
 let best=null,bd=STRIKE.reach
 for(const g of foes()){
  const d=Math.hypot(g.x-eyes.x,g.z-eyes.z),dot=d?(-sin(aim.y)*(g.x-eyes.x)-cos(aim.y)*(g.z-eyes.z))/d:1
  if(d<bd&&dot>cos(STRIKE.arc)){best=g;bd=d}
 }
 hurt=Math.max(hurt,0)
 if(!best){fighter.strike=STRIKE.cd;return}
 if(behind(best,{x:eyes.x,z:eyes.z})){best.down=true;fighter.strike=STRIKE.cd;return note(t('Silat lock · the soldier goes down quietly'))}
 const r=hitGuard(fighter,best)
 if(r==='down')note(t('The soldier falls'))
}
function parry(){if(armed()&&startParry(fighter))note(t('Parry'))}
function roll(){
 if(!armed()||!startRoll(fighter))return
 const pressed=k=>+keys.has(k),x=pressed('KeyD')-pressed('KeyA')+stickX,z=pressed('KeyW')-pressed('KeyS')+stickY
 const l=Math.hypot(x,z)||1,ix=x/l,iz=(x||z)?z/l:-1
 rollDir=[(cos(aim.y)*ix-sin(aim.y)*iz),(-sin(aim.y)*ix-cos(aim.y)*iz)]
}
function launch(kind,speed){
 const fx=-sin(aim.y)*cos(aim.x),fy=sin(aim.x)+STONE.lift,fz=-cos(aim.y)*cos(aim.x)
 pebble={kind,p:{x:eyes.x+fx*.5,y:eyes.y-.1,z:eyes.z+fz*.5},v:{x:fx*speed,y:fy*speed,z:fz*speed}}
 rock3.visible=kind==='batu'
}
function throwStone(){
 if(!armed()||pebble||stones<=0)return
 stones--;stoneT=0;launch('batu',STONE.speed)
}
function throwTorch(){
 if(!armed()||pebble)return
 if(log.bag.obor<=0)return note(t('No torches left · Pak Awang the smith sells them'))
 log.bag.obor--;hud();launch('obor',TORCH.speed)
}
function throwPepper(){
 if(!armed())return
 if(log.bag.lada<=0)return note(t('No pepper left · the spice seller has more'))
 log.bag.lada--;hud()
 const [x,z]=ahead(1.1)
 puff.position.set(x,eyes.y-.35,z);puff.visible=true;puffT=PEPPER.puff
 const n=blind(foes(),eyes.x,eyes.z)
 note(n?t(n>1?'Pepper! {n} soldiers blinded':'Pepper! A soldier is blinded',{n}):t('Pepper thrown · nobody close enough'))
}
function eat(){
 if(fly||mission.state)return
 const missing=MAX_HP-fighter.hp,food=meal(log.bag,missing)
 if(!food)return note(t('You have nothing to eat'))
 if(!missing&&wind.v>=WIND.you.max-.01)return note(t('You are not hungry'))
 log.bag[food]--
 fighter.hp=Math.min(MAX_HP,fighter.hp+ITEMS[food].heal);fighter.since=0;wind.v=WIND.you.max;wind.spent=false
 hud();note(t('You eat {what} · health {hp}/{max}',{what:t(ITEMS[food].name).toLowerCase(),hp:fighter.hp,max:MAX_HP}))
}
function useTool(){
 if(tool==='batu')return throwStone()
 if(tool==='lada')return throwPepper()
 throwTorch()
}
function pickTool(){
 tool=nextTool(tool);hud()
 note(t(TOOL_NAME[tool]))
}
function lampSwitch(){
 if(fly||mission.state)return
 lamp=!lamp;$('lampBtn').setAttribute('aria-pressed',String(lamp));note(t(lamp?'Lamp lit':'Lamp out · harder to see you at night'))
}
function clearSpot(x,z,r,h){
 for(let d=0;d<r;d+=2)for(let k=0;k<12;k++){
  const px=x+sin(k*PI/6)*d,pz=z+cos(k*PI/6)*d,probe={...h,x:px,z:pz}
  if(footing(px,pz)&&hoofed(probe,px,pz))return [px,pz]
 }
 return null
}
function whistle(){
 if(fly||mission.state||riding||rowing||swim||climb)return
 const h=mine
 if(!h)return note(t('You have no horse yet · ride one first'))
 for(const g of foes())hear(g,eyes.x,eyes.z,CALL.hear)
 const d=Math.hypot(h.x-eyes.x,h.z-eyes.z)
 if(d<=CALL.stop+1)return note(t('Your horse is right here'))
 if(d>CALL.far){
  const at=clearSpot(eyes.x+sin(aim.y)*CALL.lead,eyes.z+cos(aim.y)*CALL.lead,30,h)??clearSpot(eyes.x,eyes.z,12,h)
  if(!at)return note(t('Your horse cannot reach you here'))
  h.x=at[0];h.z=at[1]
 }
 h.goal=null;h.pen=null;h.graze=Infinity;called={h,t:0,still:0}
 note(t('You whistle for your horse'))
}
function stepCalled(dt){
 const c=called
 if(!c)return
 const h=c.h
 if(h.rider){called=null;return}
 c.t+=dt
 const go=approach(h,eyes.x,eyes.z)
 if(!go){h.speed=0;called=null;return note(t('Your horse is here'))}
 const [mx,mz]=steer(h,go.dx,go.dz,dt,go.run),x0=h.x,z0=h.z
 const a0=h.a
 for(const k of [0,.6,-.6,1.2,-1.2,1.8,-1.8]){
  const x=mx*cos(k)+mz*sin(k),z=-mx*sin(k)+mz*cos(k)
  h.a=a0+k
  if(hoofed(h,h.x+x,h.z+z)){h.x+=x;h.z+=z;break}
  h.a=a0
 }
 c.still=Math.hypot(h.x-x0,h.z-z0)<Math.hypot(mx,mz)*.3?c.still+dt:0
 if(c.still>CALL.stuck||c.t>CALL.give){
  const at=clearSpot(eyes.x+sin(aim.y)*5,eyes.z+cos(aim.y)*5,10,h)
  if(at){h.x=at[0];h.z=at[1];h.a=Math.atan2(eyes.x-h.x,eyes.z-h.z)}
  h.speed=0;called=null;note(t('Your horse is here'))
 }
}
function flames(step){
 torches=burn(torches,step)
 const f=torches[0]
 flame.visible=torchLight.visible=!!f
 if(f){
  const k=.85+.15*sin(time.value*23)*sin(time.value*7)
  flame.position.set(f.x,f.y+.22,f.z);flame.scale.setScalar(k)
  torchLight.position.set(f.x,f.y+.6,f.z);torchLight.intensity=24*k
 }
 if(puffT>0){
  puffT=max(0,puffT-step)
  const k=1-puffT/PEPPER.puff
  puff.scale.setScalar(.6+PEPPER.reach*.6*k);puff.material.opacity=.5*(1-k);puff.visible=puffT>0
 }
}
function stoneFlight(step){
 stoneT+=step
 if(stones<STONE.carry&&stoneT>STONE.refill){stones++;stoneT=0;hud()}
 flames(step)
 if(!pebble){if(!torches.length)flame.visible=false;return}
 flight(pebble.p,pebble.v,step)
 const {x,y,z}=pebble.p
 rock3.position.set(x,y,z)
 if(pebble.kind==='obor'){flame.visible=true;flame.position.set(x,y,z)}
 const water=y<SWIM.surface&&ground(x,z)<SWIM.surface
 if(y<=floor(x,z)||water||obstacles.some(o=>hits(x,z,0,o))&&y<3||solidAt(x,y,z)){
  const kind=pebble.kind
  pebble=null;rock3.visible=false
  water?plunge():foot(0)
  if(kind==='obor'&&!water){
   torches=[{x,y:max(y,floor(x,z)),z,t:TORCH.burn}]
   const seen=foes().filter(g=>hear(g,x,z,TORCH.hear)).length
   if(distract(street,x,z)){note(t('The soldiers turn toward the sound'));hud()}
   else note(t(seen?'The torch burns · soldiers come to look':'The torch burns on the ground'))
   return
  }
  if(kind==='obor')return note(t('The torch hisses out in the water'))
  const heard=foes().filter(g=>hear(g,x,z)).length
  if(distract(street,x,z)){note(t('The soldiers turn toward the sound'));hud()}
  else if(heard)note(t(heard>1?'Soldiers go to look':'A soldier goes to look'))
 }
}
function beaten(){
 $('fade').style.opacity='1'
 setTimeout(()=>{
  patrols.reset();fighter=newFighter();log.pitis=Math.max(0,log.pitis-5);hud()
  place(-20,1.61,-5.5,PI/2,0);$('fade').style.opacity='0'
  note(t('You come to by the market gate · 5 pitis gone'))
 },window.still?0:900)
}
function combat(step){
 tickFighter(fighter,step)
 if(!patrols)return
 const p=phases(hour),night=p.night>.5,hidden=!!swim?.under
 const range=sightRange({night,lit:night&&(lamp&&!crouch||burning(torches,eyes.x,eyes.z)||lampLit(eyes.x,eyes.z)),crouch:crouch&&!burning(torches,eyes.x,eyes.z)})
 const moving=keys.has('KeyW')||keys.has('KeyA')||keys.has('KeyS')||keys.has('KeyD')||stickX||stickY
 const running=moving&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
 const noise=riding?14:crouch||!moving?0:running?SIGHT.hear:3
 const out=patrols.update({player:fly?null:{x:eyes.x,z:eyes.z,hidden},dt:step,range,noise,
  clear:(g,q)=>{const n=Math.ceil(Math.hypot(q.x-g.x,q.z-g.z)/.7);for(let i=1;i<n;i++){const x=g.x+(q.x-g.x)*i/n,z=g.z+(q.z-g.z)*i/n;if(obstacles.some(o=>hits(x,z,0,o))||solidAt(x,floor(x,z)+1.5,z))return false}return true},
  ok:(x,z)=>onLand(x,z)&&!obstacles.some(o=>hits(x,z,.2,o))&&!blocked(x,z,floor(x,z)),floor,t:time.value,active:!mission.state&&!window.calm})
 if(out.alerted)note(t('Seen! A soldier shouts'))
 for(const g of out.landed){
  const r=struck(fighter,g)
  if(r==='parried')note(t('Parried! Strike now'))
  if(r==='hit'){hurt=1;note(t('You are hit'))}
  if(r==='beaten'){hurt=1;beaten();break}
 }
 hurt=Math.max(0,hurt-step*1.6)
 $('hurt').style.opacity=String(hurt*.55)
 const hp=$('hp');hp.textContent='◆'.repeat(fighter.hp)+'◇'.repeat(MAX_HP-fighter.hp);hp.hidden=fighter.hp===MAX_HP&&fighter.since>=4&&!fighting()
}
function interact(){
 if(mission.state)return mission.interact()
 if(!offer)return
 if(offer.kind==='takedown'){offer.guard.down=true;return note(t('Silat lock · the soldier goes down quietly'))}
 if(offer.kind==='down')return dismount()
 if(offer.kind==='ride')return mount(offer.horse)
 if(offer.kind==='rest')return rest()
 if(offer.kind==='board')return board(offer.boat)
 if(offer.kind==='ashore')return ashore()
 if(offer.kind==='fish')return fish()
 if(offer.kind==='force'){forcing={home:offer.home,t:0,beat:0};return note(t('You heave at the barred door'))}
 if(offer.kind==='search'){
  const h=offer.home,found=lootHome(h.kind,chance)
  log.searched=[...(log.searched??[]),h.id];log.pitis+=found.pitis
  if(found.item)log.bag[found.item]=(log.bag[found.item]??0)+1
  if(h.occupied&&routine(hour)==='sleep'&&chance()<.35)shout(h)
  hud()
  return note(found.item?t('You find {n} pitis and {what}',{n:found.pitis,what:t(ITEMS[found.item].name).toLowerCase()}):t('You find {n} pitis',{n:found.pitis}))
 }
 if(offer.kind==='chest'){
  const w=offer.wreck
  log.wrecks=[...(log.wrecks??[]),w.id];log.pitis+=w.pitis;log.bag[w.item]=(log.bag[w.item]??0)+1
  seabed.open(w);hud()
  return note(t('Treasure! {n} pitis and {what}',{n:w.pitis,what:t(ITEMS[w.item].name).toLowerCase()}))
 }
 if(offer.kind==='aboard'){
  const q=offer.tile
  if(rowing){rowing.speed=0;rowing=null;cast=null;bobber.visible=false}
  hush();return startClimb({x:q.x,y:q.top,z:q.z},true)
 }
 if(offer.kind==='hail'){offer.boat.hold=60;return openShop(offer.boat.kind,t(BOAT_NAMES[offer.boat.kind]),offer.boat)}
 if(talking){
  const after=next(talking)
  if(!after&&talking.end?.kind==='shop'){const {who,end}=talking;hush();return openShop(end.shop,t(who.name),who)}
  if(!after&&talking.end){note(applyJob(log,talking.end));hud()}
  talking=after
 }else talking=converse(offer.who)
 say()
}
function openShop(id,name,who){
 resetKeys();document.exitPointerLock?.()
 shop={id,name,who,sel:0};$('act').hidden=true;offer=null
 drawShop()
}
function closeShop(){
 if(!shop)return
 if(shop.who?.hold!=null)shop.who.hold=4
 shop=null;$('shop').hidden=true;hud();scan()
}
const SHOP_SAYS={ok:'',none:'',full:'You cannot carry any more of that',heavy:'Your bag is full',poor:'Not enough pitis',empty:'You have none to sell'}
const horseNear=()=>!!mine&&(riding===mine||!riding&&Math.hypot(mine.x-eyes.x,mine.z-eyes.z)<3.5)
function openBag(){
 if(shop?.id==='bag')return closeShop()
 if(fly||mission.state||shop)return
 openShop('bag',t(horseNear()?'Your bag and saddlebags':'Your bag'),null)
}
function drawBag(){
 const list=packed(log),saddle=horseNear()
 shop.sel=clamp(shop.sel,0,max(0,list.length-1))
 $('shopName').textContent=t(saddle?'Your bag and saddlebags':'Your bag')
 $('shopPurse').textContent=t('{n} pitis · bag {b}/{c}',{n:log.pitis,b:carried(log.bag),c:20})+(saddle?' · '+t('saddlebags {s}/{c}',{s:carried(log.pelana??{}),c:SADDLE}):'')
 const rowsOut=list.map((item,i)=>{
  const li=document.createElement('li'),name=document.createElement('span'),have=document.createElement('small')
  li.className=i===shop.sel?'on':''
  name.textContent=t(ITEMS[item].name)
  have.textContent=t('bag {n}',{n:log.bag[item]??0})+(saddle||log.pelana?.[item]?' · '+t('saddle {n}',{n:log.pelana?.[item]??0}):'')
  li.append(name,have)
  const food=!!ITEMS[item].heal
  for(const [label,act,ok] of saddle?[['Stow',()=>bagDeal(i,true),(log.bag[item]??0)>0],['Take',()=>bagDeal(i,false),(log.pelana?.[item]??0)>0]]:[[food?'Eat':'',()=>bagEat(i),food&&(log.bag[item]??0)>0],['',null,false]]){
   const b=document.createElement('button')
   b.textContent=label?t(label):'';b.disabled=!ok;b.onclick=act
   li.append(b)
  }
  return li
 })
 if(!rowsOut.length){const li=document.createElement('li');li.textContent=t('Nothing in your bag');rowsOut.push(li)}
 $('wares').replaceChildren(...rowsOut)
 $('shop').hidden=false
}
function bagDeal(i,into){
 const item=packed(log)[i]
 if(!item)return
 shop.sel=i
 const out=stow(log,item,into)
 if(out!=='ok'&&SHOP_SAYS[out])note(t(SHOP_SAYS[out]))
 drawShop();hud()
}
function bagEat(i){
 const item=packed(log)[i]
 if(!item||!ITEMS[item].heal||!(log.bag[item]>0))return
 shop.sel=i
 log.bag[item]--
 fighter.hp=Math.min(MAX_HP,fighter.hp+ITEMS[item].heal);fighter.since=0;wind.v=WIND.you.max;wind.spent=false
 note(t('You eat {what} · health {hp}/{max}',{what:t(ITEMS[item].name).toLowerCase(),hp:fighter.hp,max:MAX_HP}))
 drawShop();hud()
}
function deal(i,selling){
 if(shop.id==='bag')return selling?bagDeal(i,false):horseNear()?bagDeal(i,true):bagEat(i)
 const r=rows(log,shop.id)[i]
 if(!r)return
 shop.sel=i
 const out=selling?sell(log,shop.id,r.item):buy(log,shop.id,r.item)
 if(out==='ok')note(t(selling?'Sold {what} · +{n} pitis':'Bought {what} · −{n} pitis',{what:t(ITEMS[r.item].name).toLowerCase(),n:selling?r.sell:r.buy}))
 else if(SHOP_SAYS[out])note(t(SHOP_SAYS[out]))
 drawShop();hud()
}
function drawShop(){
 if(!shop)return
 if(shop.id==='bag')return drawBag()
 const list=rows(log,shop.id)
 shop.sel=clamp(shop.sel,0,list.length-1)
 $('shopName').textContent=shop.name
 $('shopPurse').textContent=t('{n} pitis',{n:log.pitis})
 $('wares').replaceChildren(...list.map((r,i)=>{
  const li=document.createElement('li'),name=document.createElement('span'),have=document.createElement('small')
  li.className=i===shop.sel?'on':''
  name.textContent=t(ITEMS[r.item].name)
  have.textContent=r.have?t('you have {n}',{n:r.have}):''
  li.append(name,have)
  for(const [price,selling] of [[r.buy,false],[r.sell,true]]){
   const b=document.createElement('button')
   b.textContent=price==null?'':t(selling?'Sell {n}':'Buy {n}',{n:price})
   b.disabled=price==null||selling&&!r.have
   b.onclick=()=>deal(i,selling)
   li.append(b)
  }
  return li
 }))
 $('shop').hidden=false
}
function shopKey(code){
 if(code==='KeyI')return closeShop()
 const n=max(1,shop.id==='bag'?packed(log).length:rows(log,shop.id).length)
 if(code==='ArrowUp'||code==='KeyW'){shop.sel=(shop.sel+n-1)%n;drawShop()}
 else if(code==='ArrowDown'||code==='KeyS'){shop.sel=(shop.sel+1)%n;drawShop()}
 else if(code==='KeyE'||code==='Enter')deal(shop.sel,false)
 else if(code==='KeyX')deal(shop.sel,true)
 else if(code==='Escape'||code==='Tab'||code==='KeyQ'||code==='Backspace')closeShop()
}
function boats2(step){
 if(mission.state||fly){for(const r of boatRigs){r.g.visible=r.man.body.visible=false;if(r.rider)r.rider.body.visible=false}return}
 const night=phases(hour).night>.5
 const blockers=[{x:eyes.x,z:eyes.z},...sampans]
 boatmen=keepBoatmen(boatmen,step,{x:eyes.x,z:eyes.z},night?BOATMEN.night:BOATMEN.max,{fits:(x,z,hd)=>ends({hd},x,z).every(([px,pz])=>swimmable(px,pz)),random:tide,blockers})
 for(const r of boatRigs)r.used=false
 for(const b of boatmen){
  let r=boatRigs.find(q=>q.id===b.id)??boatRigs.find(q=>!q.id&&q.kind===b.kind)
  if(!r){r=rigBoat(b.kind);boatRigs.push(r)}
  r.id=b.id;r.used=true
  const y=BOAT.y+.05*sin(time.value*1.2+b.p),fx=-sin(b.hd),fz=-cos(b.hd),k=r.size
  r.g.visible=true;r.g.position.set(b.x,y,b.z);r.g.rotation.y=b.hd+PI/2;r.g.rotation.z=.03*sin(time.value+b.p)
  const m=r.man
  m.body.visible=true;m.body.position.set(b.x+fx*r.seat*k,y+.32*k,b.z+fz*r.seat*k);m.body.rotation.y=b.hd+PI
  m.legs[0].rotation.x=m.legs[1].rotation.x=-1.45
  const w=sin(time.value*2.2+b.p)*Math.min(1,b.speed)
  for(const a of m.arms)a.rotation.x=-1.1-.5*w
  if(r.rider){r.rider.body.visible=true;r.rider.body.position.set(b.x+fx*.2*k,y+.32*k,b.z+fz*.2*k);r.rider.body.rotation.y=b.hd;r.rider.legs[0].rotation.x=r.rider.legs[1].rotation.x=-1.45}
 }
 for(const r of boatRigs)if(!r.used){r.id=0;r.g.visible=r.man.body.visible=false;if(r.rider)r.rider.body.visible=false}
 if(shop&&shop.who.hold!=null&&!boatmen.includes(shop.who))closeShop()
}
function rigBoat(kind){
 const size=kind==='saudagar'?1.45:kind==='tambang'?1.15:1
 const g=trader(kind==='saudagar',size,kind==='saudagar')
 const man=figure(0,0,0,2,kind==='saudagar'?'#2f3f66':'#487581','#353540',1,0,1,false)
 const rider=kind==='tambang'?figure(0,0,0,1,'#e79025','#a22e1f',1,0,1,false):null
 return {kind,g,man,rider,size,id:0,seat:{nelayan:-.9,tambang:-1.5,saudagar:1.75}[kind]}
}
function paid(n,text){log.pitis+=n;note(t('{what} · +{n} pitis',{what:t(text),n}));hud()}
function converse(f){
 const ev=street.ev
 if(f.id==='child'){
  if(ev?.phase==='lost'){settle(street);hud();return chat(f,['I followed the crowd, and then I could not find the way. My house is over there…','Really? Do not walk too fast.'])}
  return chat(f,['I am right behind you.'])
 }
 if(f.id==='mother'){
  if(ev?.phase==='home'){paid(settle(street),'Boy home safe');return chat(f,['My boy! Bless you for bringing him home. Please, take this.'])}
  return chat(f,['Have you seen my son? He is only little.'])
 }
 if(f.id==='beras'&&ev?.kind==='toll'){
  if(ev.phase==='freed'){paid(settle(street),'The rice seller thanks you');return chat(f,['It was you who turned their heads? I saw. Take this, and look after yourself.'])}
  return chat(f,['Keep back! They will turn on you next.'])
 }
 if(f.id==='rempah'&&ev?.kind==='thief'&&ev.phase==='goods'){paid(settle(street),'Goods returned');return chat(f,['Thank heaven! This feeds my children. Take a little something, with my thanks.'])}
 const d=dialogue(log,f.id,f.lines)
 if(d.apply){const msg=applyJob(log,d.apply);if(msg)note(msg);hud()}
 return chat(f,d.lines,d.end??null)
}
function hud(){
 const g=goal(log),ev=street?.ev
 const name=ev?t(STREET_NAME[ev.kind]):g?.name??''
 const text=ev?t(STREET_GOAL[ev.phase]):g?.text??''
 const count=tool==='batu'?stones:log.bag[tool]
 const key=name+text+log.pitis+tool+count+getLang()
 if(key===jobText)return
 jobText=key
 $('jobName').textContent=name;$('jobGoal').textContent=text;$('pitis').textContent=t('{n} pitis · {tool} {count}',{n:log.pitis,tool:t(TOOL_NAME[tool]),count})
 $('toolUse').textContent=t(TOOL_NAME[tool])+' '+count
 $('jobName').hidden=!name;$('jobGoal').hidden=!text
}
const TOOL_NAME={batu:'Stone',lada:'Pepper',obor:'Torch'}
function spot(p){
 for(const r of Object.values(ROUTES))for(const [x,z] of r){const d=Math.hypot(x-p.x,z-p.z);if(d>9&&d<20)return [x,z]}
 return null
}
const doorsteps=HOUSES.map(h=>[h.x+sin(h.a)*5.5,h.z+cos(h.a)*5.5])
function townLife(step){
 if(mission.state||!street)return
 const player={x:eyes.x,z:eyes.z}
 const said=stepStreet(street,step,{player,day:part(hour)==='day',random:chance,homes:doorsteps,spot,ok:(x,z)=>onLand(x,z)||landings.some(o=>hits(x,z,0,o))})
 if(said){note(t(STREET_NOTE[said]));hud()}
 townlife.update({hour,log,player,street,dt:step,t:time.value})
 const found=seek(log,eyes.x,eyes.z)
 if(found){note(applyJob(log,found));hud()}
 const pr=praying(hour)
 if(pr&&pr!==lastPrayer&&!window.still){
  const v=Math.max(.12,1-Math.hypot(eyes.x-SHRINE[0],eyes.z-SHRINE[1])/260)
  beduk(v);azan(v);note(t('{prayer} · the beduk calls to prayer',{prayer:pr[0]}))
 }
 lastPrayer=pr
 hud()
}
function scan(){
 let o=null
 const hail=!shop&&!riding&&boatmen.find(b=>Math.hypot(b.x-eyes.x,b.z-eyes.z)<BOATMEN.talk)
 const deckNear=!shop&&(swim||rowing)&&shipTiles.find(q=>q.top<feet+4.6&&Math.hypot(q.x-eyes.x,q.z-eyes.z)<q.w/2+(rowing?2.6:2.2))
 const chest=!shop&&swim&&eyes.y<SWIM.surface&&seabed?.chestNear(eyes.x,feet,eyes.z,log.wrecks??[])
 const aboard=deckNear?{kind:'aboard',tile:deckNear,label:t('Climb aboard')}:null
 const hailing=hail?{kind:'hail',boat:hail,label:t('Trade with the {who}',{who:t(BOAT_NAMES[hail.kind]).toLowerCase()})}:null
 if(shop)o=null
 else if(!fly&&!mission.state&&!mission.done&&!climb&&(!swim||hail||deckNear||chest||sampans.some(b=>Math.hypot(b.x-eyes.x,b.z-eyes.z)<BOAT.board))){
  const fishing=reeling?{kind:'fish',label:t('Hold to reel in')}:cast?{kind:'fish',label:t(biting(cast)?'Strike!':'Reel in')}:null
  const canFish=!cast&&log.bag.kail&&!riding&&!swim&&water()
  const quiet=!riding&&!rowing&&!swim&&foes().find(g=>behind(g,{x:eyes.x,z:eyes.z}))
  if(chest)o={kind:'chest',wreck:chest,label:t('Open the chest')}
  else if(quiet)o={kind:'takedown',guard:quiet,label:t('Takedown')}
  else if(riding)o={kind:'down',label:t('Get down')}
  else if(rowing)o=fishing??hailing??aboard??(shore()?{kind:'ashore',label:t('Step ashore')}:canFish?{kind:'fish',label:t('Fish here')}:null)
  else if(fishing)o=fishing
  else if(talking)o={kind:'talk',who:talking.who,label:talking.line+1<talking.lines.length?t('Next'):t(talking.end?.label??'Goodbye')}
  else{
   const f=listener(folk.filter(q=>q.p.body.visible!==false),eyes.x,eyes.z,aim.y)
   const h=!f&&nearest(herd,eyes.x,eyes.z)
   const boat=!f&&!h&&sampans.find(b=>Math.hypot(b.x-eyes.x,b.z-eyes.z)<BOAT.board)
   if(f)o={kind:'talk',who:f,label:t('Talk to {who}',{who:t(f.name).split(',')[0]})}
   else if(hailing)o=hailing
   else if(aboard)o=aboard
   else if(h)o={kind:'ride',horse:h,label:t(h.spec===GAJAH?'Ride the elephant':'Ride the horse')}
   else if(boat)o={kind:'board',boat,label:t('Row the sampan')}
   else if(atShutters())o={kind:'force',home:shopFront,label:t('Force the shutters (hold)')}
   else if(inShop()&&shopShut(hour,false)&&!log.searched?.includes('kedai'))o={kind:'search',home:shopFront,label:t('Search the shop')}
   else if(barredDoor())o={kind:'force',home:barredDoor(),label:t('Force the door (hold)')}
   else if(indoors()&&!indoors().occupied)o={kind:'rest',label:t(restUntil(hour)===7?'Sleep until morning':'Rest until evening')}
   else if(indoors()&&!log.searched?.includes(indoors().id)&&!(indoors().occupied&&routine(hour)!=='day'&&!crouch))o={kind:'search',home:indoors(),label:t('Search the house')}
   else if(canFish)o={kind:'fish',label:t('Fish here')}
  }
 }
 if(talking&&Math.hypot(talking.who.x-eyes.x,talking.who.z-eyes.z)>TALK.leave)hush()
 if(shop?.who&&Math.hypot(shop.who.x-eyes.x,shop.who.z-eyes.z)>(shop.who.hold!=null?BOATMEN.talk+2:TALK.leave))closeShop()
 if(talking)talking.who.p.talk=toward(talking.who,eyes.x,eyes.z)
 const text=o?.label??''
 if(text!==(offer?.label??'')){$('act').hidden=!o;$('actText').textContent=text}
 offer=o
}
function target(){
 const c=current(log),ev=street?.ev
 if(ev?.kind==='thief'&&ev.phase==='run')return [ev.x,ev.z]
 if(ev?.kind==='child')return ev.phase==='follow'?ev.home:[ev.x,ev.z]
 if(ev?.kind==='toll')return [ev.x,ev.z]
 if(!c)return null
 if(c.step.find)return FIND[c.step.find]
 const who=c.step.talk??c.step.bring,f=folk.find(q=>q.id===who)
 return f&&Number.isFinite(f.x)?[f.x,f.z]:null
}
let waypoint=null
function pointTo(pin){
 waypoint=pin
 atlas(true)
}
function cyclePin(dir){
 const at=PLACES.findIndex(([s])=>s===waypoint?.label)
 const [label,x,z]=PLACES[(at<0?(dir>0?0:PLACES.length-1):at+dir+PLACES.length)%PLACES.length]
 pointTo({label,x,z})
}
function pinHud(){
 const el=$('course')
 el.hidden=!waypoint||!!mission.state||fly
 if(el.hidden)return
 const {angle,distance}=bearing(eyes,aim.y,waypoint)
 if(distance<=4){
  note(t('Reached {place}',{place:t(waypoint.label)}))
  waypoint=null;el.hidden=true;return
 }
 el.firstElementChild.style.transform='rotate('+angle+'rad)'
 const msg=t(waypoint.label)+' · '+distance+' m'
 if(el.lastElementChild.textContent!==msg)el.lastElementChild.textContent=msg
}
function atlas(open=$('map').hidden){
 if(open&&(shop||mission.done||$('guide').open))return
 if(open&&$('map').hidden){document.exitPointerLock?.();resetKeys()}
 $('map').hidden=!open
 if(!open){pinHud();return}
 if(!mapBase)mapBase=paint($('chart'))
 const marks=[]
 for(const f of folk)if(Number.isFinite(f.x)&&f.id!=='child'&&f.id!=='mother')marks.push({x:f.x,z:f.z,color:'#fff8df'})
 for(const g of foes())marks.push({x:g.x,z:g.z,color:'#c73424',r:2})
 const goal=target()
 if(goal)marks.push({x:goal[0],z:goal[1],color:'#ffcf32',r:3.4})
 drawMap($('chart'),mapBase,{player:eyes,yaw:aim.y,marks,pin:waypoint})
 $('destination').textContent=waypoint?t(waypoint.label)+' · '+bearing(eyes,aim.y,waypoint).distance+' m':t('Choose a place')
 $('unpin').disabled=!waypoint
 $('mapTime').textContent=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour*60)%60).padStart(2,'0')
}
function mapKeys(e){
 e.preventDefault()
 if(['Tab','KeyN','Escape','Enter','Space'].includes(e.code))atlas(false)
 if(['ArrowRight','ArrowDown'].includes(e.code))cyclePin(1)
 if(['ArrowLeft','ArrowUp'].includes(e.code))cyclePin(-1)
 if(['Backspace','Delete'].includes(e.code))pointTo(null)
}
function mapPad(pad){
 if(!pad)return
 const hit=i=>pad.buttons[i]?.pressed&&!padWas[i]
 if(hit(8)||hit(0)||hit(1)||hit(9))atlas(false)
 else if(hit(12)||hit(14))cyclePin(-1)
 else if(hit(13)||hit(15))cyclePin(1)
 else if(hit(2))pointTo(null)
 padWas=pad.buttons.map(b=>b.pressed)
}
function snapshot(){
 const free=!mission.state&&!mission.done&&!fly&&!riding&&!rowing&&!swim&&!climb
 return {v:1,log,hour,stones,tool,lamp,horse:mine?herd.indexOf(mine):-1,pos:free?[eyes.x,eyes.z,aim.y]:null}
}
function persist(){
 if(!window.still&&!resetting)save(snapshot())
}
function keep2(step){
 if(window.still||resetting)return
 saved+=step
 if(saved>10){saved=0;persist()}
}
function restore(){
 const s=load()
 if(!s)return
 log={...newLog(),...s.log,bag:{...newLog().bag,...s.log?.bag}}
 if(herd[s.horse]?.spec===HORSE)mine=herd[s.horse]
 hour=s.hour??hour;stones=s.stones??stones;tool=TOOLS.includes(s.tool)?s.tool:tool;lamp=s.lamp??lamp;$('lampBtn').setAttribute('aria-pressed',String(lamp))
 if(s.pos&&walkable(s.pos[0],s.pos[1],floor(s.pos[0],s.pos[1]))){
  const [x,z,a]=s.pos;place(x,floor(x,z)+1.61,z,a,0);lastPlace=[x,floor(x,z)+1.61,z,a,0]
 }
 note(t('Welcome back'))
}
function view(on=!third){
 if(on&&!third)heading=turned=aim.y+PI
 third=on;$('view').setAttribute('aria-pressed',String(on))
 note(t(on?'Third person':'First person'))
}
function mode(on){
 fly=on;$('fly').setAttribute('aria-pressed',String(on));body.classList.toggle('flying',on)
}
function startVolley(){
 for(const b of sampans)if(b.loose){b.x=b.harbour.x;b.z=b.harbour.z;b.hd=b.harbour.a-PI/2;b.speed=0;hulls[b.harbour.hull]=b.harbour.rect}
 resetKeys()
 mode(false)
 clearHint()
 third=false;$('view').setAttribute('aria-pressed','false')
 hour=17.5;weather.target=weather.rain=weather.left=0;sky()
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
  mode(true);note(t(body.classList.contains('touch')?'Free camera · ↑ ↓ height':'Free camera · Q down · E up'))
 }else{
  mode(false);place(...lastPlace);note(t('On foot'))
 }
}
function lighting(){
 const [name,at]=nextPhase(hour)
 hour=at;sky()
 note(t(name))
}
function mute(){audio=!audio;sound(audio);$('mute').classList.toggle('off',!audio);note(t(audio?'Sound on':'Sound off'))}
function look(dx,dy){
 aim.y-=dx*settings.sens;aim.x=clamp(aim.x-dy*settings.sens*(settings.invert?-1:1),-1.48,1.48)
}
function clearHint(){$('hint').style.opacity=0;$('touchhint').style.opacity=0}
let usingPad=false,padId=''
function inputHints(on,pad){
 const id=on?pad?.id??'':''
 if(on===usingPad&&id===padId)return
 usingPad=on;padId=id
 const g=a=>padButton(a,id)
 $('actionKey').textContent=on?g('interact'):'E';$('actKey').textContent=on?g('interact'):'E'
 $('againKey').textContent=on?g('jump'):'V'
 $('leaveKey').textContent=on?g('crouch'):'R'
 $('enter').querySelector('kbd').textContent=on?g('volley'):'V'
 controlsTable()
}
function controlsTable(){
 const head=document.createElement('tr')
 for(const h of ['Action','Keyboard','Controller','Touch']){const th=document.createElement('th');th.textContent=t(h);head.append(th)}
 const rows=PAD.map(a=>{
  const r=document.createElement('tr'),A=ACTIONS[a]
  for(const v of [t(A.name),[...A.keys.map(k=>KEY_LABEL[k]),...(MOUSE[a]?[t(MOUSE[a])]:[])].join(' / '),padButton(a,padId),t(TOUCH_LABEL[A.touch])]){const td=document.createElement('td');td.textContent=v;r.append(td)}
  return r
 })
 $('controlsTable').replaceChildren(head,...rows)
}
function engage(e){
 inputHints(false)
 if(e?.pointerType==='touch')body.classList.add('touch')
 if(audio&&e?.target?.closest?.('#mute')==null&&e?.code!=='KeyM')sound(true)
}
function resetKeys(){
 keys.clear();drag=joy=null;stickX=stickY=0;stickRun=false;$('thumb').style.transform=''
}
function guide(){
 if($('guide').open)return $('guide').close()
 document.exitPointerLock?.();resetKeys();catchBook();$('guide').showModal()
}
const monitor=createMonitor()
function quality(){
 const name=monitor.nextMode()
 resize(monitor.scale);mission.quality(monitor.scale)
 $('quality').textContent=t(name)
 $('metrics').textContent=t('Measuring…')
 note(t('Quality · {q}',{q:t(name)}))
}
function language(l){
 setLang(l);translate(document.body);document.documentElement.lang=l
 jobText='';mapBase=null;offer=null;$('act').hidden=true
 $('quality').textContent=t(monitor.name)
 controlsTable()
 hud();if(talking)say()
}
function captions(){
 mission.captions=!mission.captions
 $('subtitles').checked=mission.captions
 note(t(mission.captions?'Sound captions on':'Sound captions off'))
}
function metrics(){
 $('metrics').hidden=!$('metrics').hidden
 $('counter').checked=!$('metrics').hidden
}
function configure(){
 const more=$('more')
 const collapse=()=>more.setAttribute('aria-expanded','false')
 more.onclick=()=>more.setAttribute('aria-expanded',more.getAttribute('aria-expanded')!=='true')
 $('extras').addEventListener('click',collapse)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('nav'))collapse()})
 document.addEventListener('keydown',collapse)
 $('enter').onclick=startVolley
 $('use').onclick=mission.interact
 $('act').onclick=interact
 $('act').addEventListener('pointerdown',()=>{reelTouch=true})
 for(const ev of ['pointerup','pointercancel','pointerleave'])$('act').addEventListener(ev,()=>{reelTouch=false})
 $('view').onclick=()=>view()
 $('again').onclick=startVolley
 $('leave').onclick=()=>go()
 $('quality').onclick=quality
 $('lang').value=getLang()
 controlsTable()
 $('lang').onchange=()=>language($('lang').value)
 $('sens').value=settings.sens
 $('sens').oninput=()=>{settings.sens=Number($('sens').value);keepPrefs(settings)}
 $('invert').checked=settings.invert
 $('invert').onchange=()=>{settings.invert=$('invert').checked;keepPrefs(settings)}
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
 for(const [id,fn] of [['strikeBtn',strike],['parryBtn',parry],['rollBtn',roll],['crouchBtn',()=>{if(hang)return letGo();crouchTouch=!crouchTouch;$('crouchBtn').setAttribute('aria-pressed',String(crouchTouch))}],['toolUse',useTool],['eatBtn',eat],['toolNext',pickTool],['whistle',whistle],['lampBtn',lampSwitch]])$(id).onpointerdown=e=>{e.preventDefault();fn()}
 $('mute').onclick=mute
 $('time').onclick=lighting
 $('help').onclick=guide
 $('close').onclick=guide
 $('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()}catch{note(t('Fullscreen unavailable'))}
 }
 for(const b of document.querySelectorAll('button'))b.addEventListener('click',()=>b.blur())
 addEventListener('blur',resetKeys)
 addEventListener('pointerdown',engage,true)
 addEventListener('keydown',e=>{
  if(e.code.startsWith('Control')){keys.add(e.code);return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(e.code==='Escape')escape=false
  if(!$('map').hidden)return mapKeys(e)
  if(e.code==='Slash')return guide()
  if($('guide').open)return
  engage(e)
  if(shop){e.preventDefault();return shopKey(e.code)}
  if(e.code==='KeyV')return startVolley()
  if(e.code==='KeyE')reelHold=true
  if(e.code==='KeyE'&&reeling)return
  if(e.code==='KeyE'&&!fly)return interact()
  if(e.code==='KeyO')return view()
  if(e.code==='KeyJ')return strike()
  if(e.code==='KeyK')return parry()
  if(e.code==='KeyL')return roll()
  if(e.code==='KeyX')return useTool()
  if(e.code==='KeyQ'&&!fly&&!swim&&!mission.state)pickTool()
  if(e.code==='KeyB')return lampSwitch()
  if(e.code==='KeyZ')return eat()
  if(e.code==='KeyI')return openBag()
  if(e.code==='Escape'){if(!$('map').hidden)return atlas(false);escape=true;return}
  if(e.code==='Tab'||e.code==='KeyN'){e.preventDefault();return atlas()}
  if(e.code==='Space'){e.preventDefault();return leap()}
  if(e.code==='KeyP')metrics()
  if(e.code==='KeyG')quality()
  if(e.code==='KeyF')flyMode()
  if(e.code==='KeyH')whistle()
  if(e.code==='KeyU')body.classList.toggle('clean')
  if(e.code==='KeyM')mute()
  if(e.code==='KeyT')lighting()
  if(e.code==='KeyR')go()
  if(!mission.state&&/^Digit[123]$/.test(e.code))go(Number(e.code.slice(-1))-1)
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 })
 addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyE')reelHold=false;if(e.code==='Escape'&&escape&&!$('guide').open)guide();if(e.code==='Escape')escape=false})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(mission.done)return
  if(document.pointerLockElement){if(e.button===0)strike();if(e.button===2)parry();return}
  if(drag||e.button!==0)return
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
   try{canvas.requestPointerLock?.()?.catch(()=>note(t('Drag to look around')))}catch{note(t('Drag to look around'))}
  }
  drag=null
 }
 canvas.onlostpointercapture=()=>{drag=null}
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)note(t('Esc to release mouse'))})
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX*.0023,e.movementY*.0023)})
 $('stick').onpointerdown=e=>{
  joy=e.pointerId;$('stick').setPointerCapture(joy);$('stick').onpointermove(e)
 }
 $('stick').onpointermove=e=>{
  if(e.pointerId!==joy)return
  const r=$('stick').getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5
  const d=max(38,Math.hypot(x,y))
  stickX=x/d;stickY=-y/d;stickRun=Math.hypot(x,y)>46;$('thumb').style.transform='translate('+stickX*32+'px,'+(-stickY*32)+'px)'
 }
 $('stick').onlostpointercapture=()=>{joy=null;stickX=stickY=0;stickRun=false;$('thumb').style.transform=''}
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
 if(x<WEST+1||x>44||z<NORTH+1||z>SOUTH-1||footing(x,z)||topAt(x,z,SWIM.surface+1)>SWIM.surface-1.6)return false
 if(hulls.some(o=>hits(x,z,.25,o)))return false
 return ground(x,z)<SWIM.surface-.25
}
const ahead=d=>[eyes.x-sin(aim.y)*d,eyes.z-cos(aim.y)*d]
function startClimb(to,out=false){
 climb={t:0,dur:climbTime(to.y-feet),from:{x:eyes.x,y:feet,z:eyes.z},to,out};vy=0
}
function grab(g){
 hang={...g,leap:{t:0,from:{x:eyes.x,y:feet,z:eyes.z}},calm:.4,held:keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight')||crouchPad};vy=0;crouch=false
 aim.y=g.yaw
 heading=turned=Math.atan2(-Math.sin(g.yaw),-Math.cos(g.yaw))
}
function hangInput(){
 const pressed=k=>+keys.has(k),x=pressed('KeyD')-pressed('KeyA')+stickX,z=pressed('KeyW')-pressed('KeyS')+stickY
 const mx=cos(aim.y)*x-sin(aim.y)*z,mz=-sin(aim.y)*x-cos(aim.y)*z
 const [tx,tz]=hang.tan,nx=sin(hang.yaw),nz=cos(hang.yaw)
 return {lat:mx*tx+mz*tz,into:-(mx*nx+mz*nz),any:!!(x||z)}
}
function hangJump(){
 if(hang.leap)return
 const {lat,into}=hangInput()
 const side=abs(lat)>.3?Math.sign(lat):0
 const g=leapTo(hang,true,side)??(side?leapTo(hang,false,side):null)
 if(!g){
  const top=side?null:topRoom(hang)
  if(top){hang=null;startClimb(top)}
  return
 }
 hang={...g,leap:{t:0,from:{x:eyes.x,y:feet,z:eyes.z}},calm:.15,held:hang.held}
}
function letGo(){
 const nx=sin(hang.yaw),nz=cos(hang.yaw)
 eyes.x+=nx*.2;eyes.z+=nz*.2;hang=null;vy=0;feet-=.05
}
function hangMove(dt){
 hangPhase+=dt
 if(hang.leap){
  const L=hang.leap
  L.t+=dt
  const k=min(1,L.t/HANG.leap)
  eyes.x=L.from.x+(hang.x-L.from.x)*k;eyes.z=L.from.z+(hang.z-L.from.z)*k
  feet=L.from.y+(hang.feet-L.from.y)*k+.5*sin(PI*k);eyes.y=feet+1.61
  if(k>=1)hang.leap=null
  return
 }
 const {lat,into}=hangInput(),drop=keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight')||crouchPad
 if(!drop)hang.held=false
 if(hang.calm>0){hang.calm-=dt;eyes.x=hang.x;eyes.z=hang.z;feet=hang.feet;eyes.y=feet+1.61;return}
 if(drop&&!hang.held||into<-.6)return letGo()
 if(into>.6&&abs(lat)<.4){
  hangPull+=dt
  if(hangPull>.18){const top=topRoom(hang);if(top){hang=null;hangPull=0;return startClimb(top)}}
 }else hangPull=0
 if(abs(lat)>.25){
  const next=shimmy(hang,Math.sign(lat)*HANG.speed*dt)
  if(!blocked(next.x,next.z,next.feet,1.6)||next.b!==hang.b){hang={...next,leap:null,calm:0,held:hang.held};pace+=HANG.speed*dt}
 }
 eyes.x=hang.x;eyes.z=hang.z;feet=hang.feet;eyes.y=feet+1.61
}
function leap(){
 if(fly||climb||mission.done)return
 if(hang)return hangJump()
 if(riding){if(vy===0&&lift===0)vy=4.4;return}
 if(swim){
  for(const d of [.6,1,1.4]){
   const [x,z]=ahead(d),top=standing(x,z,feet+SWIM.climb+1.2)
   if((footing(x,z)||topAt(x,z,feet+SWIM.climb+1.2)>-Infinity)&&top-feet<=SWIM.climb+1.2&&!blocked(x,z,top))return startClimb({x,y:top,z},true)
  }
  return
 }
 const high=edgeAhead(eyes.x,eyes.z,aim.y,feet)
 if(high&&high.y-feet>HANG.min)return grab(high)
 const edge=ledge(eyes.x,eyes.z,aim.y,feet)
 if(edge)return startClimb(edge)
 const [wx,wz]=[1.1,1.9,2.7].map(ahead).find(([x,z])=>swimmable(x,z))??ahead(1.1)
 if(swimmable(wx,wz)){dive={t:0,dur:.62,from:{x:eyes.x,y:feet,z:eyes.z},to:{x:wx+(wx-eyes.x)*.8,z:wz+(wz-eyes.z)*.8},wet:false};heading=turned=Math.atan2(wx-eyes.x,wz-eyes.z);vy=0;return}
 if(vy===0)vy=4.6
}
function swimMove(dt,dx,dz,run,dive){
 breathe(swim,dt,dive)
 const k=swimSpeed(swim,run)/(run?4.3:2.32)
 let moved=0
 for(const [mx,mz] of [[dx*k,0],[0,dz*k]]){
  if(!mx&&!mz)continue
  const x=eyes.x+mx,z=eyes.z+mz
  if(swimmable(x,z)&&!blocked(x,z,feet,1.2)){eyes.x=x;eyes.z=z;moved+=mx*mx+mz*mz;continue}
  if(!swim.under&&footing(x,z)&&standing(x,z,feet+3)<=SWIM.exit&&walkable(x,z,standing(x,z,feet+3))){
   splash.ripple(eyes.x,eyes.z,.5);startClimb({x,y:standing(x,z,feet+3),z},true);return
  }
 }
 if(moved)heading=Math.atan2(dx,dz)
 const was=feet
 feet=swimFeet(swim,feet,dt,max(ground(eyes.x,eyes.z),topAt(eyes.x,eyes.z,feet+.2))+.15,moved&&swim.under?sin(aim.x)*SWIM.dive*1.4:0)
 feet=max(feet,ground(eyes.x,eyes.z)+.05)
 pace+=Math.sqrt(moved)
 stroking+=((moved?1:0)-stroking)*min(1,dt*5)
 stroke+=dt*(moved?(run?7:5):1.6)
 lean=feet-was
 rippleT-=dt
 if(moved&&!swim.under&&rippleT<=0){splash.ripple(eyes.x,eyes.z);rippleT=run?.45:.7}
 eyes.y=feet+1.61+.035*sin(time.value*2.1)+.03*stroking*sin(stroke*2)
 body.classList.toggle('under',eyes.y<SWIM.surface)
 $('breath').hidden=swim.breath>=SWIM.breath
 $('breath').firstElementChild.style.transform='scaleX('+(swim.breath/SWIM.breath)+')'
}
function hoofed(h,x,z){
 const f=floor(h.x,h.z)
 return footprint(h,x,z).every(([px,pz])=>footing(px,pz)&&abs(floor(px,pz)-f)<.9&&!obstacles.some(o=>hits(px,pz,.12,o))&&!blocked(px,pz,f,h.spec.tall))
}
function ride(dt,dx,dz,run){
 const h=riding,[mx,mz]=steer(h,dx,dz,dt,run)
 if(mx||mz){
  if(hoofed(h,h.x+mx,h.z+mz)){h.x+=mx;h.z+=mz}
  else if(hoofed(h,h.x+mx,h.z))h.x+=mx
  else if(hoofed(h,h.x,h.z+mz))h.z+=mz
  else h.speed*=.4
 }
 if(vy||lift){vy-=20*dt;lift=max(0,lift+vy*dt);if(lift===0)vy=0}
 h.lift=lift
 const step=Math.hypot(mx,mz)
 pace+=step;footstep+=step
 if(footstep>(h.speed>4.2?1.7:1.05)&&!lift){foot(stepSide*1.6);stepSide*=-1;footstep=0}
 feet=floor(h.x,h.z)+lift;eyes.x=h.x;eyes.z=h.z
 eyes.y=feet+h.spec.eye+(h.speed>4.2?.07:.025)*abs(sin(h.phase*2*PI))*min(1,h.speed/2)
}
let padWas=[],stickRun=false,crouchTouch=false,escape=false,crouchPad=false
const gamepad=()=>navigator.getGamepads?.()?.find(g=>g&&g.mapping==='standard')
function move(dt){
 const pad0=gamepad(),hit=a=>!!pad0?.buttons[PAD.indexOf(a)]?.pressed&&!padWas[PAD.indexOf(a)]
 if(hit('pause')&&!(shop&&!$('guide').open)){padWas=pad0.buttons.map(b=>b.pressed);return guide()}
 if($('guide').open){
  if(pad0){
   const items=[...$('guide').querySelectorAll('button,select,input')].filter(e=>!e.hidden&&e.offsetParent)
   const at=items.indexOf(document.activeElement)
   if(hit('lamp')||hit('throw')){const k=hit('lamp')?1:-1;items[(at+k+items.length)%items.length]?.focus()}
   const el=document.activeElement,turn=hit('whistle')?1:hit('tool')?-1:0
   if(turn&&el?.type==='range'){const v=clamp(Number(el.value)+turn*Number(el.step||1),Number(el.min),Number(el.max));el.value=String(v);el.dispatchEvent(new Event('input'))}
   if(turn&&el?.options){el.selectedIndex=(el.selectedIndex+turn+el.options.length)%el.options.length;el.dispatchEvent(new Event('change'))}
   if(hit('jump'))el?.click?.()
   if(hit('crouch'))guide()
   padWas=pad0.buttons.map(b=>b.pressed)
  }
  return
 }
 if(shop){
  if(pad0){
   for(const [a,code] of [['throw','ArrowUp'],['lamp','ArrowDown'],['jump','KeyE'],['interact','KeyE'],['eat','KeyX'],['crouch','Escape'],['bag','KeyI']])if(shop&&hit(a))shopKey(code)
   padWas=pad0.buttons.map(b=>b.pressed)
  }
  return
 }
 const pressed=k=>+keys.has(k)
 let x=pressed('KeyD')-pressed('KeyA')+stickX
 let z=pressed('KeyW')-pressed('KeyS')+stickY
 let y=pressed('KeyE')-pressed('KeyQ')
 let run=pressed('ShiftLeft')||pressed('ShiftRight')
 look((pressed('ArrowRight')-pressed('ArrowLeft'))*dt*1.85,(pressed('ArrowDown')-pressed('ArrowUp'))*dt*1.55)
 const pad=gamepad()
 run=run||stickRun
 if(pad){
  const axis=i=>Math.sign(pad.axes[i])*max(0,abs(pad.axes[i])-.165)/.835
  const down=i=>!!pad.buttons[i]?.pressed,act=a=>down(PAD.indexOf(a))&&!padWas[PAD.indexOf(a)]
  x+=axis(0);z-=axis(1);look(axis(2)*dt*2.21,axis(3)*dt*1.78)
  if(fly)y+=Number(down(PAD.indexOf('strike')))-Number(down(PAD.indexOf('parry')))
  run=run||down(PAD.indexOf('run'))
  if(pad.buttons.some(b=>b.pressed)||axis(0)||axis(1))inputHints(true,pad)
  if(act('volley'))startVolley()
  if(act('jump'))mission.done?startVolley():leap()
  if(act('interact'))mission.state&&!$('use').hidden?mission.interact():interact()
  if(act('crouch')){if(hang)letGo();else if(mission.state)go()}
  if(act('eat'))eat()
  if(!fly&&act('strike'))strike()
  if(!fly&&!swim&&act('parry'))parry()
  if(act('roll'))roll()
  if(act('map')){padWas=pad.buttons.map(b=>b.pressed);return atlas()}
  if(act('fly'))flyMode()
  if(act('view'))view()
  if(act('throw'))useTool()
  if(act('lamp'))lampSwitch()
  if(act('tool')&&!fly&&!mission.state)pickTool()
  if(act('whistle'))whistle()
  if(act('bag'))openBag()
  reelPad=down(PAD.indexOf('interact'))
  crouchPad=down(PAD.indexOf('crouch'))
  padWas=pad.buttons.map(b=>b.pressed)
 }else if(usingPad)inputHints(false)
 if(mission.done)return
 crouch=!fly&&!swim&&!riding&&!rowing&&(pressed('KeyC')||pressed('ControlLeft')||pressed('ControlRight')||crouchPad||crouchTouch)
 if(crouch)run=false
 const going=!!(x||z)
 if(riding)run=pant(riding.wind,dt,!!run&&going,going)
 else if(!fly&&!swim&&!rowing&&!mission.state)run=pant(wind,dt,!!run&&going,going)
 else pant(wind,dt,false,false)
 for(const h of herd)if(h.wind&&!h.rider)pant(h.wind,dt,false,false)
 const w=riding?riding.wind:wind,top=WIND[w.kind].max
 $('wind').hidden=w.v>=top-.01||fly||swim||rowing
 $('wind').firstElementChild.style.transform='scaleX('+(w.v/top)+')'
 $('wind').classList.toggle('spent',w.spent)
 const l=max(1,Math.hypot(x,z)),v=dt*(run?4.3:crouch?1.2:2.32)*(fly?1.77:1)/l
 const dx=(cos(aim.y)*x-sin(aim.y)*z)*v,dz=(-sin(aim.y)*x-cos(aim.y)*z)*v
 if(x||z||y)clearHint()
 if(fly){
  eyes.x=clamp(eyes.x+dx,WEST,SEA);eyes.z=clamp(eyes.z+dz,NORTH,SOUTH);eyes.y=clamp(eyes.y+y*v,floor(eyes.x,eyes.z)>0?floor(eyes.x,eyes.z)+.5:.28,40)
 }else{
  if(hang){hangMove(dt);space(eyes.x);return}
  if(dive){
   dive.t+=dt
   const k=min(1,dive.t/dive.dur),{from,to}=dive
   eyes.x=from.x+(to.x-from.x)*k;eyes.z=from.z+(to.z-from.z)*k
   const low=max(SWIM.surface-2.3,ground(eyes.x,eyes.z)+.3)
   feet=from.y+(low-from.y)*k*k+1.1*4*k*(1-k)*(1-k*.5)
   eyes.y=feet+1.61
   if(!dive.wet&&feet+.8<SWIM.surface){dive.wet=true;plunge();splash.burst(eyes.x,eyes.z,1.2)}
   if(!swimmable(eyes.x,eyes.z)&&k<1){eyes.x-=(to.x-from.x)*dt/dive.dur;eyes.z-=(to.z-from.z)*dt/dive.dur}
   body.classList.toggle('under',eyes.y<SWIM.surface)
   if(k>=1){dive=null;swim=newSwim();body.classList.add('swimming')}
   space(eyes.x);return
  }
  if(climb){
   climb.t+=dt
   const q=climbPose(climb.from,climb.to,climb.t,climb.dur)
   eyes.x=q.x;eyes.z=q.z;feet=q.y;eyes.y=feet+1.61
   if(climb.t>=climb.dur){if(climb.out){swim=null;body.classList.remove('swimming','under');$('breath').hidden=true}climb=null}
   space(eyes.x);return
  }
  if(cast&&(x||z)&&!rowing){if(reeling){reeling=null;$('reel').hidden=true;note(t('It slipped the hook'))}else note(t('You reel in'));cast=null;bobber.visible=false}
  if(rowing){rowBoat(dt,x,z,run);space(eyes.x);return}
  if(riding){ride(dt,dx,dz,run);space(eyes.x);return}
  if(swim){swimMove(dt,dx,dz,run,pressed('KeyC')||pressed('ControlLeft')||pressed('ControlRight')||pressed('KeyQ')||crouchPad||crouchTouch);space(eyes.x);return}
  let moved=0
  if(rollDir&&fighter.roll>0){
   const k=ROLL.speed*dt,rx=rollDir[0]*k,rz=rollDir[1]*k
   if(walkable(eyes.x+rx,eyes.z))eyes.x+=rx
   if(walkable(eyes.x,eyes.z+rz))eyes.z+=rz
  }else rollDir=null
  if(crouch&&(dx||dz)&&vy===0){
   const l=Math.hypot(dx,dz),ax=eyes.x+dx/l*.4,az=eyes.z+dz/l*.4
   if(standing(ax,az,feet)<feet-1.4){const g=dropGrip(eyes.x,eyes.z,feet,dx,dz);if(g){grab(g);return}}
  }
  if(dx&&walkable(eyes.x+dx,eyes.z)){eyes.x+=dx;moved+=dx*dx}
  if(dz&&walkable(eyes.x,eyes.z+dz)){eyes.z+=dz;moved+=dz*dz}
  if(moved)heading=Math.atan2(dx,dz)
  if(dt>0)stride+=(min(1,Math.sqrt(moved)/dt/2.32)-stride)*min(1,dt*14)
  pace+=Math.sqrt(moved);footstep+=Math.sqrt(moved)
  if(footstep>.89&&vy===0){foot(stepSide);stepSide*=-1;footstep=0}
  const s=standing(eyes.x,eyes.z,feet)
  if(vy>0||feet-s>STEP){
   vy-=20*dt;feet+=vy*dt
   if(feet<=s){feet=s;vy=0}
   if(s===-Infinity&&feet<=SWIM.surface+SWIM.float+.4){swim=newSwim();body.classList.add('swimming');plunge();splash.burst(eyes.x,eyes.z,.9)}
  }else{feet=s;vy=0}
  const target=feet+(crouch?1.05:fighter.roll>0?.9:1.61)+(moved?.026*sin(pace*7.06):0)
  eyes.y=abs(target-eyes.y)>.6?target:eyes.y+(target-eyes.y)*min(1,dt*15)
 }
 space(eyes.x)
}
let last=0
function sky(){
 daylight(hour,weather.rain)
 const p=phases(hour),lit=p.late>.6||p.night>.3
 glow(lit,time.value)
 drops?.(weather.rain);shower(weather.rain)
 lantern.intensity=lamp?p.night*30:0;lantern.position.set(eyes.x,eyes.y+.35,eyes.z)
 $('time').setAttribute('aria-pressed',String(lit))
}
function rest(){
 hush();$('fade').style.opacity='1'
 setTimeout(()=>{
  hour=restUntil(hour);weather.target=weather.rain=weather.left=0;sky()
  $('fade').style.opacity='0';note(t('You rest · {when}',{when:t(phaseName(hour))}))
 },window.still?0:800)
}
function barredDoor(){
 return homes.find(h=>barred(h,hour,h.state.forced)&&Math.hypot(doorOf(h).x-eyes.x,doorOf(h).z-eyes.z)<1.8&&!inHome(h,eyes.x,eyes.z,feet))??null
}
function indoors(){
 return homes.find(h=>inHome(h,eyes.x,eyes.z,feet))??null
}
const holding=()=>reelHold||reelPad||reelTouch
function shout(h){
 h.state.shouted=true;h.state.awake=true
 note(t('“Thief! Get out of our house!”'))
 for(const g of foes())hear(g,eyes.x,eyes.z,HOMES.shout)
}
function makeDoor(h){
 const g=new Group(),leaf=new Mesh(new BoxGeometry(.9,1.9,.05),new MeshStandardMaterial({color:0x6b4a2e,roughness:.9}))
 leaf.position.set(.45,.95,.03);g.add(leaf)
 const bar=new Mesh(new BoxGeometry(1.1,.08,.08),new MeshStandardMaterial({color:0x3a2618}));bar.position.set(.45,1.05,.1);g.add(bar)
 const pelita=new Mesh(new CylinderGeometry(.05,.07,.12,8),new MeshBasicMaterial({color:0xffb050}))
 pelita.position.set(1.1,1.75,.12);g.add(pelita)
 const d=doorOf(h)
 const [hx,hz]=[d.x-cos(h.a)*.45,d.z+sin(h.a)*.45]
 const [ox,oz]=[sin(h.a)*.09,cos(h.a)*.09]
 g.position.set(hx+ox,d.y,hz+oz);g.rotation.y=h.a;scene.add(g)
 return {g,leaf,bar,pelita,angle:0}
}
function households(step){
 homeT-=step
 const player={x:eyes.x,z:eyes.z}
 for(const h of homes){
  const d=doorOf(h),near=Math.hypot(d.x-eyes.x,d.z-eyes.z)
  if(hour>=7&&hour<8)h.state.forced=false,h.state.awake=false
  const shut=barred(h,hour,h.state.forced)
  h.lock.y0=shut?d.y-.1:-1e3;h.lock.y1=shut?d.y+2.1:-1e3
  if(near>HOMES.near){if(h.view)h.view.g.visible=false;continue}
  h.view??=makeDoor(h)
  const v=h.view,open=!shut&&(near<HOMES.open||family.some(f=>f.home===h&&f.moving))
  v.g.visible=true
  v.angle+=((open?1.7:0)-v.angle)*min(1,step*4)
  v.g.rotation.y=h.a-v.angle;v.bar.visible=shut
  v.pelita.visible=lamplit(h,hour)
 }
 const inn=indoors()
 if(inn?.occupied&&!fly&&!mission.state){
  const r=routine(hour)
  if(r==='home'&&!inn.state.shouted)shout(inn)
  if(r==='sleep'&&!inn.state.shouted){
   if(inn.state.awake||stir(inn.state,hour,false,step,crouch)==='woke')shout(inn)
  }
 }
 for(const h of homes)if(h!==inn)h.state.shouted=false,h.state.noise=0
 if(homeT>0)return
 homeT=.5
 const ranked=homes.filter(h=>Math.hypot(h.x-eyes.x,h.z-eyes.z)<HOMES.near).sort((a,b)=>Math.hypot(a.x-eyes.x,a.z-eyes.z)-Math.hypot(b.x-eyes.x,b.z-eyes.z))
 const wanted=[]
 for(const h of ranked){
  if(!h.occupied)continue
  const r=routine(hour),list=homeSpots(h,h.state.awake&&r==='sleep'?'home':r).slice(0,r==='day'?Math.min(h.size,1+Math.floor(h.size/2)):h.size)
  for(const [lx,lz,y,pose,turn] of list)wanted.push({h,lx,lz,y,pose,turn})
 }
 while(family.length<min(wanted.length,HOMES.people)){
  const k=family.length,rig=figure(0,0,0,k%3,['#8a4a2a','#2f5a4a','#6a3a5a','#c99a43'][k%4],['#353540','#a22e1f','#245666'][k%3],k%5===4?.75:1,0,1,false)
  family.push({rig,home:null})
 }
 family.forEach((f,i)=>{
  const w=wanted[i],b=f.rig.body
  b.visible=!!w;f.home=w?.h??null
  if(!w)return
  const [x,z]=[w.h.x+cos(w.h.a)*w.lx+sin(w.h.a)*w.lz,w.h.z-sin(w.h.a)*w.lx+cos(w.h.a)*w.lz]
  const y=standing(x,z,w.y+.6)
  b.rotation.set(0,w.h.a+w.turn,0)
  for(const l of f.rig.legs)l.rotation.set(0,0,0)
  if(w.pose==='lie'){b.rotation.set(-PI/2,w.h.a+PI/2,0,'YXZ');b.position.set(x,y+.12,z)}
  else if(w.pose==='sit'){b.position.set(x,y-.42,z);for(const l of f.rig.legs)l.rotation.x=-1.45}
  else b.position.set(x,y,z)
 })
 const lit=homes.filter(h=>lamplit(h,hour)).sort((a,b)=>Math.hypot(a.x-eyes.x,a.z-eyes.z)-Math.hypot(b.x-eyes.x,b.z-eyes.z))
 lampPool.forEach((l,i)=>{
  const h=lit[i]
  l.intensity=h&&Math.hypot(h.x-eyes.x,h.z-eyes.z)<70?11:0
  if(h){const d=doorOf(h);l.position.set(d.x+sin(h.a)*1.4,d.y+1.9,d.z+cos(h.a)*1.4)}
 })
}
function makeShutters(){
 const y=standing(SHOP.x,SHOP.z-1,3),g=new Group(),wood=new MeshStandardMaterial({color:0x5e4028,roughness:.95})
 for(const bx of [-4,0,4]){
  const p=new Mesh(new BoxGeometry(3.8,2.5,.06),wood);p.position.set(SHOP.x+bx,y+1.25,SHOP.front-.03);g.add(p)
  for(const k of [-1.2,-.4,.4,1.2]){const s=new Mesh(new BoxGeometry(.05,2.5,.08),wood);s.position.set(SHOP.x+bx+k,y+1.25,SHOP.front-.07);g.add(s)}
 }
 const bar=new Mesh(new BoxGeometry(12.2,.1,.1),new MeshStandardMaterial({color:0x3a2618}));bar.position.set(SHOP.x,y+1.2,SHOP.front-.14);g.add(bar)
 g.visible=false;scene.add(g)
 const lock={x0:SHOP.x-SHOP.half,x1:SHOP.x+SHOP.half,z0:SHOP.front-.15,z1:SHOP.front+.05,y0:-1e3,y1:-1e3}
 solids.push(lock)
 return {g,y,lock,state:{},occupied:false,id:'kedai',kind:'kedai',keepers:folk.filter(f=>['buah','tembikar','kain'].includes(f.id))}
}
function shopHours(){
 const s=shopFront,shut=shopShut(hour,s.state.forced),closed=shopShut(hour,false)
 if(hour>=7&&hour<8)s.state.forced=false
 s.g.visible=shut
 s.lock.y0=shut?s.y-.1:-1e3;s.lock.y1=shut?s.y+2.6:-1e3
 for(const k of s.keepers)k.p.body.visible=!closed
}
const inShop=()=>Math.abs(eyes.x-SHOP.x)<SHOP.half-.3&&eyes.z>SHOP.front&&eyes.z<SHOP.front+SHOP.depth&&feet>shopFront.y-.3
const atShutters=()=>shopShut(hour,shopFront.state.forced)&&Math.abs(eyes.x-SHOP.x)<SHOP.half&&eyes.z<SHOP.front&&eyes.z>SHOP.front-1.8
function lampLit(x,z){return homes.some(h=>lamplit(h,hour)&&Math.hypot(doorOf(h).x-x,doorOf(h).z-z)<HOMES.lit)}
function force(step){
 if(!forcing)return
 if(!holding()){forcing=null;return note(t('You leave the door be'))}
 forcing.t+=step;forcing.beat-=step
 if(forcing.beat<=0){forcing.beat=HOMES.forceBeat;foot(0);for(const g of foes())hear(g,eyes.x,eyes.z,HOMES.forceHear)}
 if(forcing.t>=HOMES.force){
  const h=forcing.home
  h.state.forced=true;forcing=null
  if(chance()<HOMES.wake)h.state.awake=true
  note(t(h.state.awake?'The bar gives way · someone stirs inside':'The bar gives way'))
 }
}
function simulate(dt){
 if(!$('map').hidden)return mapPad(gamepad())
 const step=$('guide').open||document.hidden?0:dt
 time.value+=step
 move(step)
 if(!$('map').hidden)return
 pinHud()
 stepFlock(flock,step,fly?null:{x:eyes.x,z:eyes.z},(x,z)=>onLand(x,z)&&!blocked(x,z,floor(x,z))&&!obstacles.some(o=>hits(x,z,.1,o)),chance,h=>cluck(h.x-eyes.x))
 perch(rigs,flock,floor)
 stepCalled(step)
 for(const h of herd)if(called?.h!==h)roam(h,step,chance,(x,z)=>hoofed(h,x,z))
 horsePose(steeds,herd,(x,z)=>floor(x,z),time.value,step)
 for(const [i,h] of herd.entries())steeds[i].g.position.y+=h.lift||0
 townLife(step)
 combat(step)
 stoneFlight(step)
 splash?.step(step)
 seabed?.step(step,swim?{x:eyes.x,z:eyes.z}:null,!!(swim||dive))
 keep2(step)
 moor()
 boats2(step)
 landFish(step)
 households(step)
 shopHours()
 force(step)
 if(cast&&!reeling){
  const r=stepCast(cast,step)
  if(r==='bite')note(t('Bite! Press E'))
  if(r==='gone'){note(t('It got away'));cast=null;bobber.visible=false}
  else bobber.position.y=SWIM.surface+(biting(cast)?-.08+.04*sin(time.value*20):.03+.015*sin(time.value*3))
 }
 fauna.step(step,fly?null:{x:eyes.x,z:eyes.z},hour,!!swim,bitten)
 scan()
 rock(time.value)
 mission.tick(step)
 const raid=mission.state?.seconds??null
 motion(raid??time.value,raid)
 if(!mission.state&&!window.still){hour=(hour+step/HOUR)%24;stepWeather(weather,step/HOUR,chance)}
 sky()
}
const keep=eyes.clone()
function boom(){
 const wet=swim||dive
 const back=riding?(riding.spec===GAJAH?7.5:4.9):wet?3.8:3.1,up=riding?.4:wet?.75:.3
 const cx=-sin(aim.y)*cos(aim.x),cy=sin(aim.x),cz=-cos(aim.y)*cos(aim.x)
 const px=eyes.x,py=eyes.y+up,pz=eyes.z
 let d=.4
 for(;d<back;d+=.15){
  const x=px-cx*d,y=py-cy*d,z=pz-cz*d
  if(y<(wet&&!footing(x,z)?ground(x,z):floor(x,z))+.3||solidAt(x,y,z)||y<5&&obstacles.some(o=>hits(x,z,.05,o)))break
 }
 d=max(.3,d-.3)
 return [px-cx*d,py-cy*d,pz-cz*d]
}
function poseMe(dt){
 const {body:b,hips,legs,arms,forearms,head}=me
 gear.blade.visible=false
 gear.ends.rotation.x=.05+.07*sin(time.value*2)+.23*stride
 gear.ends.rotation.z=.06*sin(time.value*3)+.11*stride*sin(pace*3.4)
 b.rotation.set(0,0,0);hips.rotation.set(0,0,0);head.rotation.set(0,0,0)
 for(const l of legs)l.rotation.set(0,0,0)
 for(const a of arms)a.rotation.set(0,0,0)
 for(const f of forearms)f.rotation.set(0,0,0)
 if(rowing){
  b.position.set(rowing.x,BOAT.y+.32,rowing.z);b.rotation.y=rowing.hd+PI
  legs[0].rotation.x=legs[1].rotation.x=-1.45
  const k=sin(pace*2.2)
  for(const a of arms)a.rotation.x=-1.1-.5*k
  return
 }
 if(riding){
  b.position.set(riding.x,floor(riding.x,riding.z)+lift+riding.spec.seat,riding.z);b.rotation.y=riding.a
  legs[0].rotation.set(-.45,0,-.62);legs[1].rotation.set(-.45,0,.62)
  for(const a of arms)a.rotation.x=-.55
  for(const f of forearms)f.rotation.x=-.5
  return
 }
 turned+=Math.atan2(sin(heading-turned),cos(heading-turned))*min(1,dt*10)
 b.rotation.y=turned
 const fx=sin(turned),fz=cos(turned)
 if(swim||dive){
  const under=swim?.under||dive||eyes.y<SWIM.surface-.2
  const want=dive?2.3*min(1,dive.t/dive.dur*1.6):under?(lean<-.002?1.9:lean>.002?1.0:1.45):.35+1.05*stroking
  bodyPitch+=(want-bodyPitch)*min(1,dt*(dive?14:5))
  const p=bodyPitch,L=1.5
  b.rotation.x=p
  const fy=under?eyes.y-.1-L*cos(p):SWIM.surface-.08-1.1*cos(p)
  b.position.set(eyes.x-fx*L*sin(p),fy,eyes.z-fz*L*sin(p))
  head.rotation.x=-.55*min(1,p)
  if(dive){for(const a of arms)a.rotation.x=-3;return}
  const c=stroke
  if(under){
   const k=(1+sin(c))/2
   for(const [i,a] of arms.entries()){a.rotation.x=-2.9+.5*k;a.rotation.z=(i?-1:1)*(.2+.9*k)}
   for(const [i,l] of legs.entries()){l.rotation.x=.35*(1-k);l.rotation.z=(i?1:-1)*.35*(1-k)}
   return
  }
  const crawl=stroking
  for(const [i,a] of arms.entries()){
   a.rotation.x=crawl*-(((c+i*PI)%(2*PI)))+(1-crawl)*(-.5+.25*sin(time.value*2.4+i*PI))
   a.rotation.z=(1-crawl)*(i?-1:1)*(.55+.35*sin(time.value*2.4))
  }
  for(const [i,l] of legs.entries())l.rotation.x=(crawl*.38*sin(c*3+i*PI))+(1-crawl)*.3*sin(time.value*2+i*PI)
  return
 }
 bodyPitch=0
 b.position.set(eyes.x,feet,eyes.z)
 if(hang){
  b.rotation.y=Math.atan2(-sin(hang.yaw),-cos(hang.yaw))
  const k=hang.leap?1:sin(hangPhase*6)*min(1,abs(hangInput().lat)*2)
  arms[0].rotation.set(-2.95+.25*max(0,k),0,.12);arms[1].rotation.set(-2.95+.25*max(0,-k),0,-.12)
  for(const f of forearms)f.rotation.x=-.15
  legs[0].rotation.x=hang.leap?-.9:.12+.25*k;legs[1].rotation.x=hang.leap?-.5:.12-.25*k
  hips.rotation.x=hang.leap?.3:-.08
  return
 }
 if(climb){
  const k=min(1,climb.t/climb.dur)
  for(const a of arms)a.rotation.x=k<.5?-2.9:-2.9+(k-.5)*4.8
  hips.rotation.x=k<.5?.25:.25-(k-.5)*.5
  legs[0].rotation.x=k<.6?.2:-1.3*sin((k-.6)/.4*PI);legs[1].rotation.x=k<.7?.25:-.4*sin((k-.7)/.3*PI)
  return
 }
 const k=sin(pace*3.4),walking=stride
 hips.rotation.y=.13*k*walking
 hips.rotation.x=.033+.12*walking+.018*sin(time.value*2.3)
 head.rotation.y=-hips.rotation.y
 forearms[0].rotation.x=forearms[1].rotation.x=-.16-.18*walking
 if(crouch){
  hips.rotation.x+=.74
  head.rotation.x=-.42
 }
 if(fighter.roll>0){
  const f=1-fighter.roll/ROLL.dur
  b.rotation.x=2*PI*f
  b.rotation.y=rollDir?Math.atan2(...rollDir):turned
  const arc=sin(f*PI)
  b.position.y+=.86*(1-cos(b.rotation.x))-.21*arc
  b.position.x-=.85*sin(b.rotation.x)*sin(b.rotation.y)
  b.position.z-=.85*sin(b.rotation.x)*cos(b.rotation.y)
  hips.rotation.x=1.25*arc
  for(const leg of legs)leg.rotation.x=-1.27*arc
  for(const arm of arms)arm.rotation.x=-1.95*arc
  return
 }
 legs[0].rotation.x=.5*k*walking;legs[1].rotation.x=-.5*k*walking
 arms[0].rotation.x=-.35*k*walking;arms[1].rotation.x=.35*k*walking
 if(vy)for(const l of legs)l.rotation.x-=.3
 if(fighter.strike>0||fighter.parry>0){
  gear.blade.visible=true
  const swing=sin(PI*(1-fighter.strike/STRIKE.cd))
  b.rotation.y=aim.y+PI
  hips.rotation.y=.37-.95*swing
  arms[0].rotation.set(-1.25-.68*swing,.42-.98*swing,-.34+.71*swing)
  forearms[0].rotation.x=-.52
  arms[1].rotation.x=fighter.parry>0?-1.32:-.44
  forearms[1].rotation.x=-1.1
 }
}
function render(dt=0){
 const outside=third&&!fly&&!mission.state&&!mission.done
 me.body.visible=outside
 if(!outside){body.classList.toggle('under',eyes.y<SWIM.surface);return draw()}
 poseMe(dt)
 const at=boom()
 body.classList.toggle('under',at[1]<SWIM.surface)
 keep.copy(eyes);eyes.set(...at);draw();eyes.copy(keep)
}
function frame(now){
 const ms=last?now-last:0;last=now
 const dt=min(.075,ms*.001)
 simulate(dt)
 if(!$('map').hidden)return requestAnimationFrame(frame)
 follow(eyes.x,eyes.z)
 render(dt)
 const report=!document.hidden&&monitor.update(ms)
 if(report){
  if(report.changed){resize(monitor.scale);mission.quality(monitor.scale)}
  $('metrics').textContent=report.changed?t('Adjusting…'):
   report.fps.toFixed(1)+' FPS  ·  p95 '+report.p95.toFixed(1)+' ms\n'+
   canvas.width+'×'+canvas.height+'  ·  '+monitor.name+' '+Math.round(monitor.scale*100)+'%'
 }
 requestAnimationFrame(frame)
}
function escapeRoute(){
 const X0=-46,X1=12,Z0=-26,Z1=22,W=X1-X0+1,H=Z1-Z0+1,GATE=[-25,-6]
 let field=null
 const spots=()=>crowd().map(p=>[p.x,p.z])
 function open(i,j,folk){
  const x=X0+i,z=Z0+j
  return walkable(x,z,floor(x,z))||folk.some(([a,b])=>Math.hypot(a-x,b-z)<.8)
 }
 function flow(){
  const folk=spots(),ok=new Uint8Array(W*H),dist=new Float32Array(W*H).fill(Infinity)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)ok[j*W+i]=open(i,j,folk)?1:0
  const start=(GATE[1]-Z0)*W+GATE[0]-X0,queue=[start]
  dist[start]=0
  for(let q=0;q<queue.length;q++){
   const c=queue[q],i=c%W,j=(c-i)/W
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const a=i+di,b=j+dj,n=b*W+a
    if(a<0||b<0||a>=W||b>=H||!ok[n])continue
    if(di&&dj&&!(ok[j*W+a]&&ok[b*W+i]))continue
    const d=dist[c]+(di&&dj?1.414:1)
    if(d<dist[n]){dist[n]=d;queue.push(n)}
   }
  }
  return dist
 }
 return (x,z)=>{
  field??=flow()
  let c=-1,best=Infinity
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
   const i=Math.round(x)-X0+di,j=Math.round(z)-Z0+dj
   if(i<0||j<0||i>=W||j>=H)continue
   const d=field[j*W+i]+Math.hypot(X0+i-x,Z0+j-z)
   if(d<best){best=d;c=j*W+i}
  }
  if(c<0||best===Infinity)return null
  const path=[[x,floor(x,z),z]]
  for(let guard=0;guard<400&&field[c]>0;guard++){
   const i=c%W,j=(c-i)/W
   path.push([X0+i,floor(X0+i,Z0+j),Z0+j])
   let next=c
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
    const a=i+di,b=j+dj
    if(a>=0&&b>=0&&a<W&&b<H&&field[b*W+a]<field[next])next=b*W+a
   }
   if(next===c)break
   c=next
  }
  for(const [px,pz] of ROUTES.istana)path.push([px,floor(px,pz),pz])
  return path
 }
}
function build(){
 harbour();town();islands();market()
 const sampan=fleet()
 life();lamps();canopy()
 mission=createMission(sampan)
 land()
 hulls=[]
 const moored=[]
 boats.forEach(([g],i)=>{
  const c=crafts[i]
  if(c.kind===2){
   for(const q of deckTiles(c)){
    const r=[q.x-q.w/2,q.z-q.w/2,q.x+q.w/2,q.z+q.w/2]
    shipTiles.push(q);solid(r[0],r[1],r[2],r[3],q.top-2.2,q.top);hulls.push(r)
   }
   return
  }
  const b=new Box3().setFromObject(g)
  hulls.push([b.min.x,b.min.z,b.max.x,b.max.z])
  if(g!==sampan)moored.push({c,hull:hulls.length-1})
 })
 flock=newFlock(YARDS,2,chance);rigs=hens(flock);perch(rigs,flock,floor)
 const pen={x:PADDOCK[0],z:PADDOCK[1],hx:9,hz:6}
 herd=[...newHerd([[pen.x-4,pen.z-2,pen],[pen.x+3,pen.z+2,pen],[pen.x-1,pen.z+3,pen],[-80.5,-59],[-35,-19]],chance),...newHerd([[-73,-64],[-68,-68]],chance,GAJAH)];steeds=horseRigs(herd)
 horsePose(steeds,herd,floor,0,0)
 folk=FOLK.map(f=>{const a=Math.atan2(f.look[0]-f.x,f.look[1]-f.z);const p=townsfolk(f.x,f.z,a,f.kind,f.shirt,f.skirt);p.body.position.y=floor(f.x,f.z);return {...f,a,p}})
 sampans=LAUNCH.map(([x,z,hd])=>({g:dinghy(),x,z,hd,speed:0,p:chance()*6}))
 for(const {c,hull} of moored)sampans.push({g:c.g,x:c.x,z:c.z,hd:c.a-PI/2,speed:0,p:c.x,harbour:{x:c.x,z:c.z,a:c.a,hull,rect:hulls[hull]},loose:false})
 fauna=createFauna({ok:(x,z)=>onLand(x,z)&&!obstacles.some(o=>hits(x,z,.1,o)),floor,random:chance})
 moor();fauna.step(0,null,hour,false)
 patrols=createPatrols({random:chance})
 patrols.update({player:null,dt:0,range:0,noise:0,clear:()=>true,ok:()=>true,floor,t:0,active:false})
 townlife=createTownLife({floor});folk.push(...townlife.folk);street=newStreet(chance)
 townlife.update({hour,log,player:{x:eyes.x,z:eyes.z},street,dt:0,t:0})
 routes(escapeRoute())
 me=figure(0,0,0,0,'#2d4b57','#8b2f22',1,0,1,false);me.body.visible=false;gear=dress(me)
 for(const [x,z] of [[1.8,-22.85],[-13,-7],[-16,6],[-14,20],[-2.76,1.8],[2.53,-14.41],[2.55,-6.36],[2.68,2.57],[2.48,15.28]])rect(x,z,.28,.28)
 drops=rainfall()
 splash=createSplash(scene,SWIM.surface)
 homes=HOUSES.map((h,id)=>{const f=homeFrame(h,ground),hh={...f,id,...household(h),state:{}},d=doorOf(hh),c=cos(h.a),sn=sin(h.a);const ex=.55*Math.abs(c)+.12*Math.abs(sn),ez=.55*Math.abs(sn)+.12*Math.abs(c);hh.lock={x0:d.x-ex,x1:d.x+ex,z0:d.z-ez,z1:d.z+ez,y0:-1e3,y1:-1e3};solids.push(hh.lock);return hh})
 shopFront=makeShutters()
 for(let i=0;i<HOMES.lights;i++){const l=new PointLight(0xffa04a,0,13,1.5);l.position.set(0,-50,0);scene.add(l);lampPool.push(l)}
 seabed=createSeabed({ground,SEA,NORTH,SOUTH,sea:(x,z)=>inland(x,z)<-1&&swimmable(x,z),surface:SWIM.surface,random:rng(1513)})
 configure();sky();go()
 if(!window.still){restore();sky();hud()}
 seabed.shut(log.wrecks??[])
 addEventListener('pagehide',persist)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
 $('chart').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect()
  const pin=mapLocation((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height)
  if(pin)pointTo(pin)
 }
 $('prevPlace').onclick=()=>cyclePin(-1)
 $('nextPlace').onclick=()=>cyclePin(1)
 $('unpin').onclick=()=>pointTo(null)
 $('mapClose').onclick=()=>atlas(false)
 $('mapBtn').onclick=()=>atlas()
 $('bagBtn').onclick=openBag
 $('shopClose').onclick=closeShop
 $('restart').onclick=()=>{resetting=true;wipe();location.reload()};rock(0);motion(0);draw()
 window.ready=true
 if(window.still){
  $('loading').remove()
  const poseAt=(...args)=>{place(...args);follow(eyes.x,eyes.z)}
  window.view=(...args)=>{poseAt(...args);render()}
  window.debug={poseAt,mission,sampan,simulate,evening,move,eyes,walkable,go,frame,canvas,draw,scene,floor,standing,leap,swimmable,flock,solids,herd,folk,sampans,throwStone,atlas,snapshot,stones:()=>stones,patrols:()=>patrols,fighter:()=>fighter,strike,parry,roll,fauna:()=>fauna,cast:()=>cast,render,scan,interact,aim,log,street,life:()=>townlife,weather,clock:h=>{if(h!=null){hour=h;sky()}return hour},body:()=>({feet,vy,climb,swim,riding,third,talking,offer,crouch,shop,hang}),seabed:()=>seabed,reeling:()=>reeling,homes:()=>homes,door:doorOf,shop:()=>shopFront,boatmen:()=>boatmen,deal,tools:()=>({tool,torches,lamp,wind,called,mine})}
 }else{
  $('loading').style.opacity=0;setTimeout(()=>$('loading').remove(),650)
  requestAnimationFrame(frame)
 }
}
document.documentElement.lang=getLang();translate(document.body)
requestAnimationFrame(build)
