export const RADIUS=.19,STEP=.45,HEAD=1.7,REACH=3.7
export const solids=[]

export function solid(x0,z0,x1,z1,y0,y1){
  solids.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),y0,y1})
}
const inside=(b,x,z,m=0)=>x>=b.x0-m&&x<=b.x1+m&&z>=b.z0-m&&z<=b.z1+m

export function topAt(x,z,feet){
  let best=-Infinity
  for(const b of solids)if(b.y1<=feet+STEP&&b.y1>best&&inside(b,x,z))best=b.y1
  return best
}
export function blocked(x,z,feet,head=HEAD){
  return solids.some(b=>inside(b,x,z,RADIUS)&&b.y0<feet+head&&b.y1>feet+STEP)
}
export function solidAt(x,y,z){
  return solids.some(b=>inside(b,x,z)&&y>=b.y0&&y<=b.y1)
}
export function support(x,z,feet,base){
  return Math.max(base,topAt(x,z,feet))
}

export function ledge(x,z,yaw,feet,rise=REACH){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  for(const reach of [.15,.5,.85]){
    const px=x+dx*(RADIUS+reach),pz=z+dz*(RADIUS+reach)
    const tops=solids.filter(b=>inside(b,px,pz,.05)&&b.y1>feet+STEP&&b.y1<=feet+rise&&!(b.y0>feet&&inside(b,x,z)))
      .sort((a,b)=>a.y1-b.y1)
    for(const b of tops)for(const inset of [.5,.1]){
      const ix=Math.min(inset,(b.x1-b.x0)/2),iz=Math.min(inset,(b.z1-b.z0)/2)
      const t={x:Math.max(b.x0+ix,Math.min(b.x1-ix,x+dx*(RADIUS+.95))),y:b.y1,z:Math.max(b.z0+iz,Math.min(b.z1-iz,z+dz*(RADIUS+.95)))}
      if(topAt(t.x,t.z,t.y)<t.y-.1)continue
      if(blocked(t.x,t.z,t.y))continue
      if(solids.some(c=>c!==b&&inside(c,x,z)&&c.y0>feet&&c.y0<t.y))continue
      return t
    }
  }
  return null
}

export function climbTime(rise){return .35+rise*.13}
export function climbPose(from,to,t,dur){
  const k=Math.min(1,t/dur),up=Math.min(1,k/.6),over=Math.max(0,(k-.45)/.55)
  return {x:from.x+(to.x-from.x)*over,y:from.y+(to.y-from.y)*(1-(1-up)**2),z:from.z+(to.z-from.z)*over}
}
