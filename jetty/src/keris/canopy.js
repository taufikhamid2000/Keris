import * as T from 'three'

export function leaves(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')
 let seed=37
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<76;i++){
  const a=i*2.4,d=94*Math.sqrt(r()),x=128+Math.cos(a)*d,y=133+Math.sin(a)*d*.86
  c.fillStyle='#72726d'
  c.beginPath();c.ellipse(x,y,19,16,0,0,Math.PI*2);c.fill()
  for(let j=0;j<48;j++){
   const k=j*2.4,l=30*Math.sqrt(r()),v=Math.floor(88+70*r()+55*(j/48)+32*(1-y/256))
   c.fillStyle='rgb('+v+','+v+','+v+')'
   c.beginPath()
   c.ellipse(x+Math.cos(k)*l,y+Math.sin(k)*l*.84,4+6*r(),2+2*r(),k+r(),0,Math.PI*2)
   c.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}
