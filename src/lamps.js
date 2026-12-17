import * as T from 'three'
import {scene,at,cyl,line,flush,PI,cos,sin} from './craft.js'

const lampShell=new T.MeshBasicMaterial({color:new T.Color(3,1.42,.39)})
const lights=[]
export function lamps(){
 const metal='#6c3d1f',rim='#bb7831'
 const texture=document.createElement('canvas');texture.width=texture.height=128
 const ctx=texture.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#ffe6aaff');g.addColorStop(.13,'#ffba54aa');g.addColorStop(.33,'#ff8e2147');g.addColorStop(1,'#ff840000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(texture);map.colorSpace=T.SRGBColorSpace
 const glass=new T.CylinderGeometry(.094,.089,.171,8)
 for(let [x,z,height] of [[-1,4.03,1.89],[-1.34,.19,1.88],[-1.05,-6.2,1.91],[-1.13,-14.6,1.83],[-.91,15.63,1.85],[-1.09,19.43,1.88],[-16.34,1.2,1.91],[-16.34,-7.72,1.91],[-16.34,10.2,1.91],[-16.34,19.2,1.91]]){
  at(x,height,z,0,()=>{
   line([0,.187,0],[0,.71,0],.008,metal)
   cyl(0,.122,0,.141,.071,metal,'plain',8,.055)
   cyl(0,.087,0,.143,.021,rim,'plain',8)
   cyl(0,.167,0,.042,.081,metal,'plain',8)
   cyl(0,-.115,0,.049,.076,metal,'plain',8,.117)
   cyl(0,-.086,0,.124,.02,rim,'plain',8)
   for(let j=0;j<6;j++){
    const a=j*PI/3
    cyl(.095*cos(a),0,.095*sin(a),.008,.18,metal,'plain',5)
   }
  })
  const shell=new T.Mesh(glass,lampShell)
  shell.position.set(x,height,z)
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.position.copy(shell.position);sprite.scale.setScalar(1.34)
  scene.add(sprite,shell);lights.push(sprite)
 }
 flush()
}
export function glow(isLate,t){
 lampShell.color.setRGB(...(isLate?[3,1.42,.39]:[.65,.34,.11]))
 for(let i=0;i<lights.length;i++){
  lights[i].visible=isLate
  lights[i].material.opacity=.87+.088*cos(12.38*t+i*4)+.043*sin(23*t)
 }
}
