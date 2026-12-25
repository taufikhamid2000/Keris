import {at,cyl,pole,line,oval,face,box,flush,PI,cos,sin} from './craft.js'
import {Group} from 'three'
const brass='#efbc59',red='#a3241e',maroon='#5e1720',blue='#153447',black='#301b18'
const rim=(p,q,r=.005)=>line(p,q,r,brass,'plain',5)
function band(points,width,cloth){
 const pair=([x,y,z],f)=>[x+f*width[0],y+f*width[1],z+f*width[2]]
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i]
  face('songket',[pair(a,-1),pair(b,-1),pair(b,1),pair(a,1)],cloth,[[0,0],[.9,0],[.9,1],[0,1]])
  for(const side of [-1,1])rim(pair(a,side),pair(b,side),.004)
 }
}
function fittings(parent,fn){
 const group=new Group()
 parent.add(group)
 fn();flush(group,false)
 return group
}
export function dress({hips,head,legs,forearms}){
 fittings(head,()=>{
  at(0,.188,-.018,[.09,.16,-.08],()=>{
   cyl(0,0,0,.16,.082,maroon,'songket',15,.15)
   cyl(0,-.032,0,.162,.009,brass,'plain',15)
   const peak=[-.165,.172,-.086],tail=[.17,.025,-.098],knot=[-.087,-.018,-.142]
   face('songket',[peak,knot,tail],red)
   face('songket',[peak,[.055,.033,.135],tail],red)
   face('songket',[peak,[-.151,-.019,.07],knot],maroon)
   rim(peak,tail);rim(peak,knot)
   oval(...knot,.033,.029,.024,brass)
  })
 })
 fittings(hips,()=>{
  band([[-.166,.417,.078],[-.157,.482,0],[-.144,.42,-.091],[-.07,.32,-.147],[.018,.212,-.148],[.131,.07,-.104],[.15,.04,-.095]], [.048,.027,0],red)
  band([[-.15,.423,.076],[-.077,.323,.151],[.02,.212,.15],[.12,.076,.111]],[.048,.027,0],red)
  cyl(0,.055,0,.188,.1,maroon,'songket',16,.178)
  for(const y of [.016,.085])cyl(0,y,0,.19,.008,brass,'plain',16)
  for(let i=0;i<11;i++){
   const a=i*.571
   at(.188*sin(a),.05,.188*cos(a),a,()=>at(0,0,0,[0,0,PI/4],()=>box(0,0,0,.026,.026,.009,brass,'plain')))
  }
  at(-.194,.074,.04,[.89,.15,-.14],()=>{
   pole([0,-.56,0],[0,0,0],.016,black,'oak',10,.038)
   for(const y of [-.53,-.49,-.12,-.07])cyl(0,y,0,y<-.3?.022:.038,.012,brass)
   oval(0,-.018,0,.048,.039,.122,'#9a5032')
   cyl(0,.028,0,.032,.03,brass)
   pole([0,.038,0],[0,.14,.04],.019,black,'oak',8,.03)
   pole([0,.14,.04],[0,.153,-.027],.033,'#975432','oak',9,.022)
  })
 })
 for(const leg of legs)fittings(leg,()=>{
  pole([0,-.01,0],[0,-.435,0],.104,blue,'weave',10,.074)
  for(const y of [-.385,-.411])cyl(0,y,0,.079,.012,brass)
  oval(0,-.539,.036,.073,.063,.136,black)
  cyl(0,-.468,0,.072,.089,black,'oak',10)
 })
 const blade=fittings(forearms[0],()=>{
  at(.105,-.21,.185,[.25,0,-.16],()=>{
   line([0,-.065,0],[0,.09,0],.017,black)
   oval(0,.078,0,.066,.014,.033,brass)
   const pt=(i,s)=>[.009*sin(i*2)+s*.034*(1-i/10),.09+i*.042,s===0?.01:0]
   for(let i=0;i<10;i++)for(const s of [-1,1])
    face('plain',[pt(i,0),pt(i,s),pt(i+1,s),pt(i+1,0)],s>0?'#ebdfb8':'#93a4ad')
  })
 })
 blade.visible=false
 const ends=fittings(hips,()=>{
  for(const s of [-1,1])band([[0,0,0],[s*.04,-.13,-.035],[s*.056,-.27,-.071],[s*.089,-.35+s*.048,-.112]],[.038,.012,0],s<0?red:maroon)
 })
 ends.position.set(.099,.06,-.161)
 return {blade,ends}
}
