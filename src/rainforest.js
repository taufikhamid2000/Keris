import {face,pole,tint,cos,sin,PI} from './craft.js'

function thicket(x,y,z,r,colour,angle){
 for(let i=0;i<3;i++){
  const a=angle+i*PI/3,dx=r*cos(a),dz=r*sin(a),s=i===2?.29:.68
  const pt=(l,b)=>[x+dx*l-dz*b*(1-s),y+r*b*s,z+dz*l+dx*b*(1-s)]
  face('~leaves',[pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],
    [.44,.62,1.62,1.24].map(f=>tint(colour,f)),null,[0,.04,.24,.18])
 }
}
export function tree(x,h,z,height,colour,values){
 const lean=(values[0]-.5)*1.3,y=h+height*.57
 const fork=[x+lean,y,z]
 pole([x,h-.36,z],fork,.26,'#5c4231','oak',6,.134,false)
 for(let i=0;i<5;i++){
  const a=values[1]*6.28+i*2.4,dx=cos(a),dz=sin(a)
  const r=i===4?.15:height*(.12+.16*values[i+2])
  const tip=[x+lean+r*dx,y+height*(.14+.067*i),z+r*dz]
  const mid=[x+lean+r*dx*.66,y+height*(.08+.022*i),z+r*dz*.66]
  pole(fork,mid,.106,'#49372a','oak',5,.079,false)
  pole(mid,tip,.079,'#49372a','oak',5,.035,false)
  thicket(...tip,1.68+values[7+i]*1.3,tint(colour,.88+i*.145),a)
  if(i<3)pole([x+lean*.18,h+height*.11,z],[x+dx*.67,h-.18,z+dz*.67],.146,'#58422c','oak',4,.065,false)
 }
 if(values[13]>.49)thicket(x,h+.38,z,1.5,'#507839',values[14]*PI)
 else fronds(x,h,z,.68+values[16]*1.3,values[17]*6)
}
export function fronds(x,h,z,r,angle){
 const colours=['#477436','#749a3b','#5c8e35','#a5ad45','#365f2d']
 for(let i=0;i<9;i++){
  const a=angle+i*2.4,dx=r*cos(a),dz=r*sin(a),reach=.86-.066*i
  const p=(u,v)=>[x+reach*dx*u-dz*v,h+r*(u*(.2+i*.113)+1.18*u*(1-u)-Math.abs(v)*.46)-.09,z+reach*dz*u+dx*v]
  const col=colours[i%5]
  for(const s of [-1,1]){
   const k=s===1?.82:1.09
   const b=p(.52,.095*s),c=p(.82,.066*s)
   face('~plain',[p(0,0),p(.52,0),b],[tint(col,.31),tint(col,k*1.13),tint(col,k)],null,[0,.05,.08])
   face('~plain',[p(.52,0),p(.82,0),c,b],tint(col,k),null,[.05,.093,.11,.08])
   face('~plain',[p(.82,0),p(1,0),c],tint(col,k*1.18),null,[.093,.16,.11])
  }
 }
}
