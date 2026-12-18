import {ground,onPath,inland,WEST,NORTH,SOUTH} from './land.js'
export const MAP={x0:WEST,x1:24,z0:NORTH,z1:SOUTH,px:.75}
export const PLACES=[['Pasar',-5,0],['Istana',-100,-52],['Masjid',-70,66],['Kampung Hulu',-150,58],['Kampung Pantai',-60,-118],['Sawah',-162,-6],['Bendahara',-84,-2],['Gudang',-50,27],['Pandai besi',-80,-90],['Kandang kuda',-52,-72],['Menara',-66,92]]
export const toMap=(x,z)=>[(x-MAP.x0)/MAP.px,(z-MAP.z0)/MAP.px]

export function paint(canvas){
  const w=Math.round((MAP.x1-MAP.x0)/MAP.px),h=Math.round((MAP.z1-MAP.z0)/MAP.px)
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h),d=img.data
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=MAP.x0+i*MAP.px,z=MAP.z0+j*MAP.px,g=ground(x,z),k=(j*w+i)*4
    const town=x>-24.5&&x<3&&Math.abs(z)<25
    let c=town?[150,96,62]:g<-1.3?[52,92,104]:g<-.3?[112,124,100]:onPath(x,z)?[170,128,82]:inland(x,z)<9&&g<1.2?[214,190,140]:[96+g*3,128+g*2,74]
    const shade=g>0?Math.max(.75,1-(ground(x+1.5,z)-g)*.4):1
    d[k]=c[0]*shade;d[k+1]=c[1]*shade;d[k+2]=c[2]*shade;d[k+3]=255
  }
  ctx.putImageData(img,0,0)
  ctx.font='600 11px Arial';ctx.textAlign='center'
  for(const [name,x,z] of PLACES){const [u,v]=toMap(x,z);ctx.fillStyle='#000a';ctx.fillText(name,u+1,v+1);ctx.fillStyle='#fff6e0';ctx.fillText(name,u,v)}
  return ctx.getImageData(0,0,w,h)
}
export function draw(canvas,base,{player,yaw,marks}){
  const ctx=canvas.getContext('2d')
  ctx.putImageData(base,0,0)
  for(const m of marks){
    const [u,v]=toMap(m.x,m.z)
    ctx.fillStyle=m.color;ctx.strokeStyle='#000';ctx.lineWidth=1.5
    ctx.beginPath();ctx.arc(u,v,m.r??4,0,Math.PI*2);ctx.fill();ctx.stroke()
    if(m.text){ctx.font='600 8px Arial';ctx.fillStyle='#fff';ctx.fillText(m.text,u,v-7)}
  }
  const [u,v]=toMap(player.x,player.z)
  ctx.save();ctx.translate(u,v);ctx.rotate(-yaw)
  ctx.fillStyle='#ffd34a';ctx.strokeStyle='#000';ctx.lineWidth=1.5
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.restore()
}
