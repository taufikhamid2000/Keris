// Where to look before the third shot lands. Pure, so it can be tested without a browser.
import {IMPACT, LOCK} from './volley.js'

// The original sampan berth. The cue points here even after the boat has left.
export const BERTH=[4.38,-.7,3.18]
export const EARLY=14

// The cue may show from LOCK on every path, or earlier once both tasks are done.
export function cueWanted(s){
  if(!s)return false
  const t=s.seconds
  if(t>=IMPACT)return false
  return t>=LOCK || (t>=EARLY && s.boat!==null && s.orders!==null)
}

// p: the berth in camera space (x right, y up, looking down -z).
// fx, fy: projection scale (projectionMatrix elements 0 and 5).
// Returns null while the berth is comfortably in view. Otherwise returns the
// screen position for the cue, inset from the edges, and the angle it points
// (0 is right, clockwise in screen space).
export function edgeCue(p,fx,fy,width,height,inset=34){
  const [x,y,z]=p
  const front=z<-.05
  let dx,dy
  if(front){
    const nx=fx*x/-z,ny=fy*y/-z
    if(Math.abs(nx)<.82&&Math.abs(ny)<.84)return null
    dx=nx*width;dy=-ny*height
  }else{
    // Behind: point left or right, whichever turn is shorter.
    dx=x<0?-1:1;dy=0
  }
  const cx=width/2,cy=height/2,hx=cx-inset,hy=cy-inset
  const k=Math.min(Math.abs(dx)>1e-9?hx/Math.abs(dx):Infinity,Math.abs(dy)>1e-9?hy/Math.abs(dy):Infinity)
  return {x:cx+dx*k,y:cy+dy*k,angle:Math.atan2(dy,dx)}
}
