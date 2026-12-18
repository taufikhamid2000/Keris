import {box,cyl,oval,line,pick,R,PI} from './craft.js'

export const C={rattan:'#b08f55',red:'#9c2f22',indigo:'#2f3f66',gold:'#c99a43',trim:'#5a3324',brass:'#c8a048',plank:'#7d5233',clay:'#9c5a36',glaze:'#4d7f86',rope:'#b5854e',iron:'#3c3a38',porcelain:'#e8e4da',blue:'#3d5f9a',post:'#47301f',stone:'#77706a'}

export function jar(x,f,z,k=1,c=C.clay){
  oval(x,f+.3*k,z,.25*k,.3*k,.25*k,c,10,6)
  cyl(x,f+.6*k,z,.12*k,.06*k,c,'plain',10)
}

export function bilik(x0,x1,z0,z1,f,{rich=false,lamp=true}={}){
  const W=x1-x0,D=z1-z0,cx=(x0+x1)/2,back=z0+.35
  box(cx,f+.01,(z0+z1)/2-.2,W*.62,.02,D*.5,C.rattan,'reed')
  if(rich)box(cx,f+.025,(z0+z1)/2-.3,W*.32,.02,D*.3,C.red,'songket')
  const n=rich?4:2
  for(let i=0;i<n;i++)box(cx-(n-1)*.35+i*.7,f+.07,back,.5,.12,.3,[C.red,C.indigo,C.gold][i%3],'songket')
  line([x0+W*.15,f+.13,back+.05],[x0+W*.15+Math.min(1.4,W*.3),f+.13,back+.05],.13,C.rattan,'reed')
  const px=x1-.6
  box(px,f+.22,z0+.32,.85,.44,.48,C.trim)
  box(px,f+.22,z0+.32,.87,.04,.5,C.brass,'plain')
  const sx=x0+.16,mz=(z0+z1)/2
  box(sx,f+1.45,mz,.22,.04,Math.min(1.5,D*.45),C.plank)
  for(let k=0;k<3;k++)cyl(sx,f+1.55,mz-.4+k*.4,.07,.16,[C.clay,C.glaze,C.clay][k],'plain',8)
  if(lamp){cyl(sx,f+1.5,mz+.62,.06,.05,C.clay,'plain',8);oval(sx,f+1.58,mz+.62,.02,.04,.02,'#ffcf6a',5,4)}
  line([x1-.12,f+1.85,mz-D*.28],[x1-.12,f+1.85,mz+D*.22],.008,C.rope,'plain',4)
  box(x1-.12,f+1.4,mz-.05,.02,.85,.8,pick([C.indigo,C.red]),'songket')
  if(rich){
    box(cx,f+.09,z0+.75,2.4,.18,1.2,C.trim)
    for(const s of [-1,1])line([cx+s*.95,f+.3,z0+.4],[cx+s*.95,f+.3,z0+1.1],.12,C.gold,'songket',8)
    box(cx+.5,f+.08,z0+1.7,.36,.16,.26,C.brass,'plain')
    for(let k=0;k<5;k+=2){line([x0+.1,f+.05,mz+1.1+k*.18],[x0+.16,f+2.2,mz+1.1+k*.18],.018,C.post);box(x0+.16,f+2.32,mz+1.1+k*.18,.02,.22,.05,C.iron,'plain')}
  }
}

export function dapur(x0,x1,z0,z1,f){
  const cz=(z0+z1)/2,hx=x0+.55
  box(hx,f+.22,cz,.9,.45,1.3,'#6b5a48')
  box(hx,f+.46,cz,.8,.04,1.2,C.clay,'plain')
  for(let k=0;k<3;k++){const a=k*2*PI/3;oval(hx+.16*Math.cos(a),f+.53,cz-.25+.16*Math.sin(a),.07,.06,.07,C.stone,6,4)}
  cyl(hx,f+.64,cz-.25,.16,.2,C.iron,'plain',8,.12)
  oval(hx,f+.5,cz-.25,.1,.03,.1,'#ff9a3a',6,4)
  cyl(hx,f+.56,cz+.3,.12,.2,C.clay,'plain',8)
  for(let k=0;k<4;k++)line([hx-.15+k*.1,f+.05,cz+.5],[hx-.15+k*.1,f+.05,cz+1.2],.04,'#4a3527','oak',5)
  jar(x1-.4,f,z0+.4,1,C.glaze)
  box(x1-.14,f+1.2,cz,.25,.03,1,C.plank)
  for(let k=0;k<4;k++)cyl(x1-.14,f+1.24,cz-.36+k*.24,.09,.05,k%2?C.porcelain:C.blue,'plain',8,.05)
  cyl(x1-1.2,f+.33,z0+.1,.32,.02,C.rattan,'reed',10)
}

export function throne(cz,f,W){
  box(0,f+.01,cz+3.2,1.6,.02,6.4,C.red,'songket')
  for(const s of [-1,1]){
    box(s*2.6,f+.12,cz+2.6,1.8,.24,5.2,C.trim)
    box(s*2.6,f+.25,cz+2.6,1.6,.02,5,C.rattan,'reed')
  }
  box(0,f+.15,cz+.7,3.6,.3,1.4,C.trim)
  box(0,f+.42,cz,2.4,.24,1.2,C.trim)
  box(0,f+.42,cz,2.42,.04,1.22,C.gold,'plain')
  box(0,f+.62,cz-.1,1.3,.16,.8,C.red,'songket')
  for(const s of [-1,1]){
    line([s*.75,f+.75,cz-.45],[s*.75,f+.75,cz+.3],.13,C.gold,'songket',8)
    line([s*1.4,f+.54,cz-.3],[s*1.4,f+3.1,cz-.3],.025,C.gold)
    cyl(s*1.4,f+3.05,cz-.3,.55,.35,'#f1efe2','plain',12,.05)
  }
  box(0,f+1.9,cz-.62,2.6,2.6,.04,C.red,'songket')
  for(const s of [-1,1])for(let k=0;k<3;k++){
    const x=s*(W/2-.4),z=cz+1+k*2
    cyl(x,f+.6,z,.05,1.2,C.brass,'plain',6)
    oval(x,f+1.25,z,.07,.05,.07,'#ffcf6a',5,4)
  }
}
