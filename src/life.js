import * as T from 'three'
import {pose,scatter,flee,along,AWAY} from './crowd.js'
import {scene,at,box,face,cyl,line,patch,rect,oval,pole,flush,PI,sin,cos,abs,pick,R,tint} from './craft.js'
const hair='#281c1b',gold='#edba67',ink='#39221e',ivory='#f1dab0',red='#a22e1f',blue='#245666',mustard='#d3882e',black='#353540'
const people=[],birds=[]
let way=null
export function routes(fn){way=fn;for(const p of people)p.path=undefined}
export const crowd=()=>people.filter(p=>p.crowd)
function piece(parent,x,y,z,fn,casts=true){
 const g=new T.Group()
 g.position.set(x,y,z)
 parent.add(g)
 fn();flush(g,casts)
 return g
}
function portrait(skin,scarf,kind){
 const woman=kind===1,hat=kind===2
 oval(0,.102,-.006,.109,.137,.117,skin,13,10)
 oval(0,.049,.029,.089,.094,.091,skin,12,9)
 for(let s of [-1,1]){
  oval(.102*s,.078,-.003,.022,.032,.021,skin,7,4)
  if(woman)oval(.105*s,.04,.003,.01,.02,.011,gold,6,4)
  oval(.043*s,.088,.103,.021,.0065,.0072,ink,7,4)
  line([.023*s,.109,.112],[.064*s,.112,.092],.006,hair)
  oval(.081*s,.136,-.033,.033,.08,.084,hair)
 }
 pole([0,.055,.126],[0,.096,.107],.017,tint(skin,.93),'plain',6,.007)
 line([-.023,.022,.114],[.023,.021,.114],.005,'#65372a')
 if(!woman&&R()>.42){
  for(let s of [-1,1])pole([0,.039,.119],[s*.042,.021,.106],.008,hair,'plain',7,.004)
  oval(0,-.024,.065,.046,.027,.036,hair)
 }
 oval(0,.16,-.023,.116,.094,.13,hair,11,7)
 oval(0,.084,-.074,.09,.103,.06,hair)
 if(woman){
  oval(0,.148,-.152,.087,.084,.081,hair)
  line([-.088,.106,-.164],[.142,.181,-.171],.008,gold)
  for(let j=0;j<5;j++)oval(.091,.135+.038*sin(j*1.256),-.12+.042*cos(j*1.256),.022,.023,.024,ivory)
 }else if(hat){
  cyl(0,.243,0,.354,.204,'#c9995c','weave',16,.039)
  cyl(0,.139,0,.352,.012,'#684033','plain',16)
  for(const s of [-1,1])line([0,-.058,.041],[s*.148,.148,.021],.004,ink)
 }else{
  at(0,.169,0,[.07,0,.123],()=>{
   cyl(0,.023,0,.139,.079,scarf,'songket',12,.119)
   cyl(0,-.013,0,.141,.013,gold,'plain',12)
   oval(0,.065,-.014,.119,.054,.121,scarf,10)
   face('songket',[[-.116,.001,.064],[-.049,.164,-.016],[.079,.024,.106]],scarf)
   line([-.116,.001,.064],[-.049,.164,-.016],.006,gold)
  })
 }
}
export function figure(x,z,a,kind,shirt,skirt,size,gesture=0,walk=0,casts=!walk){
 const body=new T.Group(),hips=new T.Group(),waist=.91
 body.name=walk?'walker':'resident'
 hips.name='hips'
 body.add(hips)
 hips.position.y=waist
 scene.add(body);body.position.set(x,0,z);body.rotation.y=a;body.scale.setScalar(size)
 const skin=pick(['#ae6846','#b8754d','#985634','#c48253','#935436'])
 const scarf=pick([red,ivory,mustard,blue])
 const woman=kind===1
 const arms=[],forearms=[],legs=[]
 piece(hips,0,-waist,0,()=>{
  cyl(0,1.416,0,.067,.184,skin)
  const profile=[[.74,.188,.154],[.9,.167,.119],[1.014,.149,.116],[1.243,.192,.132],[1.34,.202,.11],[1.413,.08,.071]]
  for(let j=0;j<profile.length-1;j++){
   let p=profile[j],q=profile[j+1]
   patch('weave',shirt,14,1,(u,v)=>{
    const [y,w,d]=v?q:p
    return [w*sin(2*PI*u),y,d*cos(2*PI*u)]
   },[2,1])
  }
  for(let s of [-1,1])line([.071*s,1.39,.045],[0,1.202,.14],.012,gold)
  cyl(0,.962,0,.174,.128,scarf,'songket',14,.16)
  cyl(0,.993,0,.17,.014,gold,'plain',14)
  for(let s of [-1,1])oval(.176*s,1.303,0,.086,.078,.093,shirt)
  if(gesture===2){
   cyl(0,1.165,.265,.178,.261,'#c79858','weave',14,.246)
   cyl(0,1.299,.265,.251,.028,'#70402b','reed',14)
   for(let j=0;j<6;j++)oval(.128*cos(j*1.2),1.326,.265+.115*sin(j*1.2),.067,.067,.067,'#a6a340')
  }
 },casts)
 piece(body,0,0,0,()=>{
  const h=woman?.786:.378
  cyl(0,.921-h/2,0,woman?.234:.202,h,skirt,'songket',14,.164)
  cyl(0,.953-h,0,woman?.235:.204,.027,gold,'plain',14)
  cyl(0,1.001-h,0,woman?.234:.202,.013,scarf,'plain',14)
  for(let s of [-1,1]){
   if(!walk){
    pole([s*.118,.076,-s*.058],[s*.106,.621,0],.051,skin,'plain',8,.08)
    oval(s*.12,.052,.006-s*.058,.062,.043,.129,skin)
    oval(s*.12,.024,.006-s*.058,.066,.018,.136,ink)
   }
  }
 },casts)
 const head=piece(hips,0,1.469-waist,0,()=>portrait(skin,scarf,kind),casts)
 head.name='head'
 for(let s of [-1,1]){
  const elbow=[s*.071,-.31,.038]
  const hand=gesture===2?[s*.04,-.15,.283]:gesture===1&&s===1?[-.086,-.171,.28]:[s*-.034,-.527,.226]
  arms.push(piece(hips,s*.169,1.297-waist,0,()=>{
   pole([0,0,0],elbow,.082,shirt,'weave',9,.069)
   oval(...elbow,.067,.068,.068,shirt)
  },casts))
  const forearm=new T.Group()
  forearm.position.set(...elbow)
  arms.at(-1).add(forearm)
  forearms.push(forearm)
  piece(forearm,-elbow[0],-elbow[1],-elbow[2],()=>{
   pole(elbow,hand,.06,skin,'plain',8,.036)
   const cuff=elbow.map((x,i)=>x*.68+hand[i]*.32)
   pole(elbow,cuff,.071,shirt,'weave',9,.081)
   line(cuff,elbow.map((x,i)=>x*.72+hand[i]*.28),.082,gold,'plain',9)
   oval(...hand,.043,.068,.043,skin)
  },casts)
  if(walk)legs.push(piece(body,s*.106,.593,0,()=>{
   pole([0,.04,0],[0,-.519,0],.082,skin,'plain',8,.049)
   oval(0,-.547,.038,.061,.043,.124,skin)
   oval(0,-.569,.038,.068,.02,.128,ink)
  },false))
 }
 body.rotation.order='YXZ'
 return {x,z,a,body,hips,head,arms,forearms,legs,phase:R(0,6.28),gesture,walk}
}
function person(...spec){
 const p=figure(...spec)
 if(!p.walk)rect(p.x,p.z,.45,.47)
 people.push(p)
 return p
}
export function townsfolk(x,z,a,kind,shirt,skirt,size=1,gesture=0){
 return person(x,z,a,kind,shirt,skirt,size,gesture)
}
export function life(){
 const n=people.length
 person(-2.49,5.26,1.42,1,'#e79025',red,.978,1)
 person(-2.86,-.86,1.49,0,ivory,red,1.024,1)
 person(-2.44,-7.29,1.5,1,red,'#314266',.971)
 person(-2.66,-15.11,1.37,0,mustard,black,1.05,1)
 person(-2.36,13.78,1.69,1,blue,red,1.01)
 person(-.26,-1.15,-1.33,1,'#af4143',blue,.953,2)
 person(2.03,-.49,-2.6,2,ivory,blue,1.04)
 person(5.85,-3.11,1.8,0,red,black,1.035,1)
 person(7.13,-3.47,-1.19,2,blue,red,1.02,2)
 person(12.29,-4.61,1.71,0,ivory,red,.978)
 person(1.44,-12.61,-1.82,1,mustard,blue,1,1)
 person(.42,-12.73,1.36,0,'#57837c',black,1.06,1)
 person(2.18,16.94,1.84,2,red,blue,1.011,2)
 person(-14.93,8.42,-1.66,1,ivory,red,1)
 person(4.96,-20.52,2.3,2,'#a44429',blue,.968,2)
 person(.74,-10.8,0,2,'#487581',red,1.03,2,15)
 person(-13.68,-18,0,0,mustard,black,1.02,0,34)
 person(6.1,17.88,0,0,red,blue,1.05,0,0)
 for(const p of people.slice(n))p.crowd=true
 for(let i=0;i<13;i++){
  let g=new T.Group()
  scene.add(g)
  g.name='bird'
  const wings=[]
  for(let s of [-1,1])wings.push(piece(g,0,0,0,()=>{
   face('plain',[[0,0,.14],[s*.34,.078,.1],[s*.35,.08,-.062],[0,0,-.073]],'#ddd4bb')
   face('plain',[[s*.34,.078,.1],[s*.652,-.012,-.106],[s*.35,.08,-.062]],black)
  },false))
  birds.push({g,wings,phase:R(0,6.28),height:R(6,16),r:R(5,17)})
 }
}
const wrap=x=>Math.atan2(sin(x),cos(x))
export function motion(t,raid=null){
 for(const p of people){
  const {body,x,z,a,hips,head,arms,forearms,legs,phase,gesture,walk}=p
  const s=pose(p,raid)
  const u=t+phase
  let yaw=p.talk??a
  head.rotation.y=.22*sin(u*1.15)+.08*cos(u*.67)
  head.rotation.x=.096+.088*sin(u*1.33)
  head.position.y=1.47-hips.position.y+.004*cos(u*2.77)
  arms[0].rotation.x=0
  arms[1].rotation.x=gesture===1?.215*sin(u*2.18):.043*sin(u*2)
  if(walk){
   const w=s.walk?t:t-raid+s.halt
   const q=(w*.94+phase)%(2*walk+3)
   const step=s.walk&&(q<walk||q>walk+1.5&&q<walk*2+1.5)?sin(t*5.7):0
   body.position.z=z+Math.min(walk,q,Math.max(0,2*walk+1.5-q))
   yaw=PI*Math.min(1,Math.max(0,(q-walk)/1.5))+PI*Math.max(0,(q-2*walk-1.5)/1.5)
   body.position.y=.023*abs(step)
   legs[0].rotation.x=.44*step;legs[1].rotation.x=-.44*step
   if(gesture!==2)for(let i=0;i<2;i++)arms[i].rotation.x=(i?-.3:.3)*step
  }
  if(p.crowd){body.position.x=x;body.visible=true;if(!walk){body.position.z=z;body.position.y=0}}
  const run=p.crowd&&way?flee(p,raid):0
  if(run>0&&(p.path??=way(x,z))){
   const q=along(p.path,run),step=sin(t*10.5+phase)
   body.position.set(q.x,q.y+.05*abs(step),q.z);body.rotation.y=q.yaw;body.visible=!q.end
   hips.rotation.x=.3
   legs.forEach((l,i)=>l.rotation.x=(i?-.85:.85)*step)
   arms.forEach((m,i)=>m.rotation.x=(i?-.75:.75)*step)
   for(const f of forearms)f.rotation.x=-1.2
   head.rotation.set(.05,0,0)
   continue
  }
  body.rotation.y=yaw+wrap(AWAY-yaw)*s.turn
  hips.rotation.x=s.lean+.67*s.crouch
  if(s.look)head.rotation.y+=(Math.max(-1.1,Math.min(1.1,wrap(PI/2-body.rotation.y)))-head.rotation.y)*s.look
  head.rotation.x+=.23*s.cover
  for(let i=0;i<2;i++){
   const elbow=gesture===2?-.09:gesture===1&&i===1?.84:-1.28
   const shoulder=gesture===2?-.15:-1.8
   arms[i].rotation.x+=(shoulder-arms[i].rotation.x)*s.cover
   forearms[i].rotation.x=elbow*s.cover
  }
 }
 for(const {g,wings,phase,height,r} of birds){
  const a=t*.182+phase,f=scatter(raid,phase)
  g.position.set(16+cos(a)*(r+f.spread),height+f.rise+1.47*sin(a*1.8),-19+sin(a)*(r+f.spread))
  g.rotation.y=-a;g.rotation.z=.16
  wings[0].rotation.z=-.42*sin(a*37)*Math.max(.077,cos(a*4),f.flap)
  wings[1].rotation.z=-wings[0].rotation.z
 }
}
