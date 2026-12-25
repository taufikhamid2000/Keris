import {leaves} from './canopy.js'
import * as T from 'three'
export const scene=new T.Scene(), PI=Math.PI,tau=2*PI, {sin,cos,sqrt,abs,max,min,pow}=Math
let seed=1511
export const R=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const pick=a=>a[Math.floor(R(0,a.length))]
export const vec=p=>new T.Vector3(...p), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export const time={value:0}, obstacles=[],landings=[]
const batches=new Map(),materials={},cache=new Map()
let matrix=new T.Matrix4()
export function at(x,y,z,angle,fn,scale=1){
 const old=matrix
 const e=Array.isArray(angle)?angle:[0,angle,0]
 matrix=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...e,'YXZ')).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z))
 fn(); matrix=old
}
export function world(p){return vec(p).applyMatrix4(matrix).toArray()}
export function rect(x,z,w,d,walk=false){
 const p=world([x-w/2,0,z-d/2]),q=world([x+w/2,0,z+d/2])
 ;(walk?landings:obstacles).push([min(p[0],q[0]),min(p[2],q[2]),max(p[0],q[0]),max(p[2],q[2])])
}
function textile(type){
 const s=512,c=document.createElement('canvas'); c.width=c.height=s
 const ctx=c.getContext('2d'),im=ctx.createImageData(s,s),data=im.data
 const noise=new Float32Array(s*s).map(()=>R(-1,1))
 function n(x,y,u,v=u){
  x*=u/s;y*=v/s
  let i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j
  const t=(a,b)=>noise[(a&(u-1))+((b&(v-1))<<9)]
  return (1-g)*(t(i,j)*(1-f)+t(i+1,j)*f)+g*(t(i,j+1)*(1-f)+t(i+1,j+1)*f)
 }
 for(let y=0,i=0;y<s;y++)for(let x=0;x<s;x++){
  let m=217+20*n(x,y,4)+10*n(x,y,16)+12*n(x,y,64)+18*noise[y*s+x]
  if(type==='oak'||type==='reed'){
   let v=y+7*n(x,y,4,8)+2*n(x,y,8,16)
   if(type==='reed')v=y+n(x,y,16,8)*2
   m+=n(x,v,4,128)*24+n(x,v,16,512)*32+n(x,v,4,32)*19
   if(type==='reed')m+=n(x,v,2,64)*42-14
   else m-=max(0,abs(n(x,v,4,128))-.65)*88
  }
  if(type==='sail'||type==='weave'||type==='songket'){
    m+=((x%4<2)===(y%4<2)?8:-9)+10*n(x,y,2,64)
    if(type==='sail'&&x%64<3)m-=38
    if(type==='weave')m+=((x%32<16)===(y%32<16)?-16:12)
  }
  if(type==='stone'||type==='grit')m+=n(x,y,256)*31+n(x,y,32)*18
  data[i++]=m;data[i++]=m;data[i++]=m;data[i++]=255
 }
 ctx.putImageData(im,0,0)
 if(type==='oak'||type==='reed'){
  for(let j=0;j<(type==='oak'?280:1700);j++){
   const x=R(0,512),y=R(0,512),dx=R(9,260),dy=R(-3,3)
   ctx.strokeStyle=R()<.72?'#25160248':'#fff9da68';ctx.lineWidth=R(.3,2)
   for(let b of [x,x-512]){ctx.beginPath();ctx.moveTo(b,y);ctx.quadraticCurveTo(b+dx*.4,y+R(-3,3),b+dx,y+dy);ctx.stroke()}
  }
 }
 if(type==='songket'){
  ctx.lineWidth=3;ctx.strokeStyle='#8f7148'
  for(let y=0;y<=512;y+=32)for(let x=(y/32%2)*32;x<=512;x+=64){
   ctx.save();ctx.translate(x,y);ctx.rotate(PI/4);ctx.strokeRect(-13,-13,26,26);ctx.strokeRect(-5,-5,10,10);ctx.restore()
  }
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
const maps={}
function material(k){
 if(!materials[k]){
  const kind=k.replace('~','')
  const map=kind==='plain'?null:(maps[kind]??=kind==='leaves'?leaves():textile(kind))
  let m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  if(kind==='leaves')m.alphaTest=.48
  m.shadowSide=T.DoubleSide
  if(k.includes('~')){
   m.onBeforeCompile=s=>{
    s.uniforms.hours=time
    s.vertexShader='uniform float hours; attribute float flex;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       float phase=position.x*1.53 + position.z*0.9 - hours*2.25;
       transformed.z+=flex*(0.48*sin(phase*1.2)+0.17*sin(phase*2.43));
       transformed.x+=flex*(sin(phase)*0.33+0.4);
       transformed.y+=flex*cos(phase*1.37)*0.29;
    `)
   }
   m.customProgramCacheKey=()=>'sway'
  }
  materials[k]=m
 }
 return materials[k]
}
function rgb(c){
 if(typeof c!=='string')return c
 if(!cache.has(c))cache.set(c,new T.Color(c).toArray())
 return cache.get(c)
}
export function tint(c,f){return rgb(c).map(a=>a*f)}
export function face(kind,points,color,uv=null,flex=0){
 let b=batches.get(kind)
 if(!b){b={p:[],c:[],u:[],f:[],i:[],rounded:[]};batches.set(kind,b)}
 const start=b.p.length/3,m=matrix.elements
 const gradient=typeof color!=='string'&&typeof color[0]!=='number'
 const flat=gradient?null:rgb(color)
 for(let i=0;i<points.length;i++){
  const [x,y,z]=points[i],c=flat||rgb(color[i])
  b.p.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])
  b.c.push(...c);b.u.push(uv?uv[i][0]:+(i===1||i===2),uv?uv[i][1]:+(i>=2))
  if(kind.includes('~'))b.f.push(Array.isArray(flex)?flex[i]:flex)
 }
 b.i.push(start,start+1,start+2)
 if(points.length===4)b.i.push(start,start+2,start+3)
}
export function flush(parent=scene,cast=true){
 for(const [k,b] of batches){
  const geo=new T.BufferGeometry()
  const attr=(key,arr,num)=>geo.setAttribute(key,new T.Float32BufferAttribute(arr,num))
  attr('position',b.p,3);attr('color',b.c,3);attr('uv',b.u,2)
  if(b.f.length)attr('flex',b.f,1)
  geo.setIndex(b.i);geo.computeVertexNormals()
  const smooth=new T.Vector3(),origin=new T.Vector3()
  for(let [start,end,center] of b.rounded){
   origin.fromArray(center)
   for(let i=start;i<end;i++){
    smooth.fromBufferAttribute(geo.attributes.position,i).sub(origin).normalize()
    geo.attributes.normal.setXYZ(i,smooth.x,smooth.y,smooth.z)
   }
  }
  const o=new T.Mesh(geo,material(k));o.castShadow=cast;o.receiveShadow=true;parent.add(o)
 }
 batches.clear()
}
export function discard(){batches.clear()}
export function box(x,y,z,w,h,d,c,k='oak'){
 let a=x-w/2,b=x+w/2,e=y-h/2,f=y+h/2,g=z-d/2,j=z+d/2
 let u=R(),v=R()
 function panel(p,l,t){
  let du=l/2.9,dv=t/.96
  const uv=t>l?[[u,v],[u,v+l],[u+t/3,v+l],[u+t/3,v]]:[[u,v],[u+du,v],[u+du,v+dv],[u,v+dv]]
  face(k,p,c,uv)
 }
 panel([[a,e,j],[b,e,j],[b,f,j],[a,f,j]],w,h);panel([[b,e,g],[a,e,g],[a,f,g],[b,f,g]],w,h)
 panel([[b,e,j],[b,e,g],[b,f,g],[b,f,j]],d,h);panel([[a,e,g],[a,e,j],[a,f,j],[a,f,g]],d,h)
 panel([[a,f,j],[b,f,j],[b,f,g],[a,f,g]],w,d);panel([[a,e,g],[b,e,g],[b,e,j],[a,e,j]],w,d)
}
export function pole(a,b,r,c,k='plain',n=7,top=r,caps=true){
 const dir=vec(b).sub(vec(a)),len=dir.length();dir.normalize()
 const u=new T.Vector3().crossVectors(dir,abs(dir.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
 const v=new T.Vector3().crossVectors(dir,u)
 const p=[],q=[]
 for(let i=0;i<n;i++){
  const s=tau*i/n,t=u.clone().multiplyScalar(cos(s)).addScaledVector(v,sin(s))
  p.push(vec(a).addScaledVector(t,r).toArray());q.push(vec(b).addScaledVector(t,top).toArray())
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n,L=i*r*6/n,M=(i+1)*r*6/n
  face(k,[p[i],p[j],q[j],q[i]],c,[[0,L],[0,M],[len/2,M],[len/2,L]])
  if(caps&&i>0&&j!==0){
   face(k,[p[i+1],p[i],p[0]],c);if(top>0)face(k,[q[0],q[i],q[i+1]],c)
  }
 }
}
export function cyl(x,y,z,r,h,c,k='plain',n=9,t=r){pole([x,y-h/2,z],[x,y+h/2,z],r,c,k,n,t)}
export function line(a,b,r,c,k='plain',n=5){pole(a,b,r,c,k,n,r,false)}
export function oval(x,y,z,rx,ry,rz,c,n=8,m=5,k='plain'){
 const start=(batches.get(k)?.p.length||0)/3
 function pt(i,j){
  const t=i*tau/n,s=(j/m-.5)*PI
  return [x+rx*sin(t)*cos(s),y+ry*sin(s),z+rz*cos(t)*cos(s)]
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++)
  face(k,[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],c,[[i/n,j/m],[(i+1)/n,j/m],[(i+1)/n,(j+1)/m],[i/n,(j+1)/m]])
 const b=batches.get(k)
 b.rounded.push([start,b.p.length/3,world([x,y,z])])
}
export function rope(a,b,dip,r=.017,c='#73502e',count=12){
 function pt(t){const p=mix(a,b,t);p[1]-=4*t*(1-t)*dip;return p}
 for(let i=0;i<count;i++)line(pt(i/count),pt((i+1)/count),r,c)
 return pt
}
export function patch(k,c,n,m,fn,repeat=[1,1],wind=()=>0){
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  let uv=[[i/n,j/m],[(i+1)/n,j/m],[(i+1)/n,(j+1)/m],[i/n,(j+1)/m]]
  face(k,uv.map(p=>fn(...p)),typeof c==='function'?c(i,j):c,uv.map(([u,v])=>[u*repeat[0],v*repeat[1]]),uv.map(p=>wind(...p)))
 }
}
