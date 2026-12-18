import {at,box,cyl,line,oval,face,flush,world,R,PI} from './craft.js'
import {bilik,dapur} from './perabot.js'

const ATAP='#7a5a38',PLANK='#7d5233',POST='#47301f',FLOORING='#6e4a2e',TRIM='#a8794a',VOID='#1d1410',CLAY='#9c5a36',BAMBOO='#a08a4e',DARK='#3a2618'
const rad=d=>d*PI/180

const N=PI,S=0,E=PI/2
export const HOUSES=[
  ['bujang',-120,61,N],['serambi',-134,63,N],['teratak',-147,60,N],['serambi',-163,64,N],['bujang',-178,61,N],
  ['bujang',-124,35,S],['serambi',-170,38,S],['teratak',-136,34,S],
  ['bujang',-56,-100,E],['serambi',-58,-112,E],['teratak',-55,-124,E],['bujang',-59,-135,E],['serambi',-70,-104,E]
].map(([kind,x,z,a])=>({kind,x,z,a}))
export const YARDS=HOUSES.map(h=>[h.x+6*Math.sin(h.a),h.z+6*Math.cos(h.a)])

export function gable(L,hw,y0,pitch,ov=.7,horns=true){
  const tn=Math.tan(rad(pitch)),a=hw+ov,yr=y0+hw*tn,ye=y0-ov*tn
  for(const s of [-1,1]){
    face('reed',[[-L/2,ye,s*a],[L/2,ye,s*a],[L/2,yr,0],[-L/2,yr,0]],ATAP)
    line([-L/2,ye,s*a],[L/2,ye,s*a],.05,DARK)
  }
  for(const s of [-1,1]){
    const x=s*(L/2-.45)
    face('oak',[[x,y0-.05,-hw*.95],[x,yr-.15,0],[x,y0-.05,hw*.95]],PLANK)
    for(const sz of [-1,1])line([s*L/2,ye,sz*a],[s*L/2,yr,0],.05,TRIM)
    if(horns)for(const sz of [-1,1])line([s*L/2,yr-.4*tn,sz*.4],[s*L/2,yr+.42,-sz*.36],.045,DARK)
  }
}
export function hipped(w,d,y0,h,c=ATAP){
  const lo=[[-w,-d],[w,-d],[w,d],[-w,d]],ridge=[[-w*.35,0],[w*.35,0],[w*.35,0],[-w*.35,0]]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    face('reed',[[lo[i][0],y0,lo[i][1]],[lo[j][0],y0,lo[j][1]],[ridge[j][0],y0+h,ridge[j][1]],[ridge[i][0],y0+h,ridge[i][1]]],c)
  }
}

export function kampung(tools){
  for(const h of HOUSES)rumah(h,tools)
  flush()
}
export const SPECS={bujang:{W:6,D:4.6,F:1.6,H:2.3},serambi:{W:8,D:6,F:1.8,H:2.4},besar:{W:11,D:7,F:2.1,H:2.7},teratak:{W:4.4,D:3.6,F:.6,H:1.9}}
export function frame({kind,x,z,a},ground){
  const {W,D,F,H}=SPECS[kind],foot=[]
  for(const sx of [-1,1])for(const sz of [-1,1.8])foot.push(ground(x+sx*W/2*Math.cos(a)+sz*D/2*Math.sin(a),z-sx*W/2*Math.sin(a)+sz*D/2*Math.cos(a)))
  return {kind,x,z,a,W,D,F,H,base:Math.max(...foot)}
}
export function rumah({kind,x,z,a},{ground,block,wallBlocks}){
  {
    const spec={bujang:{W:6,D:4.6,F:1.6,H:2.3},serambi:{W:8,D:6,F:1.8,H:2.4},besar:{W:11,D:7,F:2.1,H:2.7},teratak:{W:4.4,D:3.6,F:.6,H:1.9}}[kind]
    const {W,D,H}=spec,foot=[]
    for(const sx of [-1,1])for(const sz of [-1,1.8])foot.push(ground(x+sx*W/2*Math.cos(a)+sz*D/2*Math.sin(a),z-sx*W/2*Math.sin(a)+sz*D/2*Math.cos(a)))
    const base=Math.max(...foot),F=spec.F
    at(x,base,z,a,()=>{
      const local=(px,pz)=>{const [wx,,wz]=world([px,0,pz]);return ground(wx,wz)-base}
      const stilts=(x0,x1,z0,z1,top,step=2,r=.1)=>{
        for(let px=x0;px<=x1+.01;px+=(x1-x0)/Math.max(1,Math.round((x1-x0)/step)))
          for(let pz=z0;pz<=z1+.01;pz+=(z1-z0)/Math.max(1,Math.round((z1-z0)/step))){
            const b=local(px,pz)-.3
            cyl(px,(b+top)/2,pz,r,top-b,POST,'oak',7)
          }
      }
      const floor=(x0,x1,z0,z1,f)=>{box((x0+x1)/2,f-.05,(z0+z1)/2,x1-x0,.1,z1-z0,FLOORING);block((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,f-.14,f)}
      const walls=(f,h,colour,windows)=>{
        for(const s of [-1,1]){
          box(0,f+h/2,s*D/2,W,h,.08,colour)
          box(s*W/2,f+h/2,0,.08,h,D,colour)
          const spots=s>0?(windows>1?[-W/3,W/3]:[W/3]):(windows>1?[-W/4,W/4]:[0])
          for(const wx of spots)box(wx,f+1.25,s*(D/2+.05),.7,.75,.03,VOID)
          box(s*(W/2+.05),f+1.25,0,.03,.75,.7,VOID)
        }
        box(0,f+.95,D/2+.05,.85,1.9,.03,VOID)
        for(const s of [-1,1])box(s*.48,f+.95,D/2+.06,.06,1.95,.06,TRIM)
        wallBlocks(-W/2,W/2,D/2,f,f+h,[[0,.9]],false,.16)
        wallBlocks(-W/2,W/2,-D/2,f,f+h,[],false,.16)
        for(const s of [-1,1])wallBlocks(-D/2,D/2,s*W/2,f,f+h,[],true,.16)
      }
      const stair=(sx,z0,f,w=.9)=>{
        let n=Math.max(2,Math.ceil(f/.27)),foot=local(sx,z0+.25*n)
        n=Math.max(2,Math.ceil((f-foot)/.27))
        foot=local(sx,z0+.25*n)
        const rise=(f-foot)/n
        for(let k=0;k<n;k++){
          const top=f-rise*(k+1),zz=z0+.25*(k+.5)
          box(sx,top-.03,zz,w,.06,.24,FLOORING)
          block(sx,zz,w,.25,top-3,top)
        }
        for(const s of [-1,1])line([sx+s*w/2,f,z0],[sx+s*w/2,foot+.02,z0+.25*n],.05,POST)
        return z0+.25*n
      }
      const jar=(jx,jz)=>{
        oval(jx,local(jx,jz)+.28,jz,.26,.3,.26,CLAY,10,6)
        cyl(jx,local(jx,jz)+.57,jz,.13,.05,CLAY,'plain',10)
        block(jx,jz,.5,.5,local(jx,jz),local(jx,jz)+.6)
      }
      if(kind==='bujang'){
        stilts(-W/2,W/2,-D/2,D/2,F)
        floor(-W/2,W/2,-D/2,D/2,F)
        bilik(-W/2+.1,W/2-.1,-D/2+.1,D/2-.1,F)
        walls(F,H,PLANK,1)
        gable(W+1.2,D/2,F+H,42)
        floor(-.65,.65,D/2,D/2+.8,F)
        const zb=stair(0,D/2+.8,F)
        jar(.9,zb+.2)
        for(let i=0;i<5;i++)line([W/2+.4,.08+i*.1+local(W/2+.4,.8),.2],[W/2+.4,.08+i*.1+local(W/2+.4,.8),1.4],.05,'#6b4a2c')
      }else if(kind==='serambi'||kind==='besar'){
        const FS=F-.35,SD=2.6
        stilts(-W/2,W/2,-D/2,D/2,F)
        stilts(-W/2,W/2,D/2+1.3,D/2+SD,FS)
        floor(-W/2,W/2,-D/2,D/2,F)
        bilik(-W/2+.1,W/2-.1,-D/2+.1,D/2-.1,F,{rich:true})
        floor(-W/2,W/2,D/2,D/2+SD,FS)
        walls(F,H,PLANK,2)
        gable(W+1.4,D/2,F+H,42)
        for(let i=0;i<=W;i++){const px=-W/2+i;if(abs(px)>.6)box(px,FS+.35,D/2+SD,.05,.7,.05,TRIM)}
        for(const s of [-1,1]){
          box(s*(W/4+.3),FS+.72,D/2+SD,W/2-.6,.08,.08,TRIM)
          box(s*W/2,FS+.72,D/2+SD/2,.08,.08,SD,TRIM)
          block(s*(W/4+.3),D/2+SD,W/2-.6,.1,FS,FS+.76)
          block(s*W/2,D/2+SD/2,.1,SD,FS,FS+.76)
        }
        for(const px of [-W/2,-.75,.75,W/2])cyl(px,FS+1,D/2+SD,.08,2,POST,'oak',7)
        at(0,0,D/2+SD/2+.1,0,()=>gable(W+.8,SD/2,FS+2,30,.6,false))
        box(-1.8,FS+.02,D/2+1.3,1.5,.03,1,'#b08f55')
        const zb=stair(0,D/2+SD,FS)
        jar(.9,zb+.2)
      }else{
        stilts(-W/2,W/2,-D/2,D/2,F,2.2,.08)
        floor(-W/2,W/2,-D/2,D/2,F)
        dapur(-W/2+.1,W/2-.1,-D/2+.1,D/2-.1,F)
        walls(F,H,BAMBOO,1)
        hipped(W/2+.5,D/2+.5,F+H,1.6)
        const zb=stair(0,D/2,F,.8)
        jar(-.8,zb+.2)
      }
    })
  }
}
const abs=Math.abs
