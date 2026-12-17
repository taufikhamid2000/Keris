import {IMPACT, LOCK} from './volley.js'

export const BERTH=[4.38,-.7,3.18]
export const EARLY=14

export function cueWanted(s){
  if(!s)return false
  const t=s.seconds
  if(t>=IMPACT)return false
  return t>=LOCK || (t>=EARLY && s.boat!==null && s.orders!==null)
}

export function edgeCue(p,fx,fy,width,height,inset=34){
  const [x,y,z]=p
  const front=z<-.05
  let dx,dy
  if(front){
    const nx=fx*x/-z,ny=fy*y/-z
    if(Math.abs(nx)<.82&&Math.abs(ny)<.84)return null
    dx=nx*width;dy=-ny*height
  }else{
    dx=x<0?-1:1;dy=0
  }
  const cx=width/2,cy=height/2,hx=cx-inset,hy=cy-inset
  const k=Math.min(Math.abs(dx)>1e-9?hx/Math.abs(dx):Infinity,Math.abs(dy)>1e-9?hy/Math.abs(dy):Infinity)
  return {x:cx+dx*k,y:cy+dy*k,angle:Math.atan2(dy,dx)}
}
