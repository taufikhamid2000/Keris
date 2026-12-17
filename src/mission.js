import {Vector3} from 'three'
import {BERTH, cueWanted, edgeCue} from './gaze.js'
import {caption, hear, newCaptions} from './captions.js'
import {loadEndings, marks, nextHint, recordEnding} from './endings.js'
import {act, advance, FINISH, goals, IMPACT, line, LOCK, nearby, newVolley, outcome, outcomes} from './volley.js'
import {camera, invalidateReflection} from './light.js'
import {raidProps} from './raid-props.js'
import {createEffects} from './raid-fx.js'
import {hushVolley,raidSound} from './sound.js'

const $=id=>document.getElementById(id)
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const marker=new Vector3()
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
function project(goal,other){
  const pin=$(goal.key+'Pin')
  const distance=Math.hypot(camera.position.x-goal.x,camera.position.z-goal.z)
  marker.set(goal.x,goal.y,goal.z).applyMatrix4(camera.matrixWorldInverse)
  const behind=marker.z>-.04
  const dir=marker.x<0?-1:1
  marker.applyMatrix4(camera.projectionMatrix)
  let x=behind?dir*innerWidth:(1+marker.x)*innerWidth*.5
  let y=behind?innerHeight*.49:(1-marker.y)*innerHeight*.5
  const X=clamp(x,46,innerWidth-46)
  const top=Math.min(141,innerHeight*.34)
  const bottom=innerHeight-Math.min(150,innerHeight*.31)
  let Y=clamp(y,top,bottom)
  // The mooring and the orders almost line up from the end of the quay.
  if(other && Math.abs(X-other.x)<96 && Math.abs(Y-other.y)<60){
    Y=other.y-top>=60 ? other.y-60 : other.y+60
  }
  pin.toggleAttribute('data-edge',x!==X||y<top||y>bottom)
  pin.style.setProperty('--dir',(Math.atan2(y-Y,x-X)+Math.PI*.25)+'rad')
  pin.style.transform='translate('+Math.round(X)+'px,'+Math.round(Y)+'px) translate(-50%,-50%)'
  text(pin.lastElementChild,(goal.key==='boat'?'Boat':'Orders')+' · '+Math.ceil(distance)+' m')
  return {x:X,y:Y}
}

export function createMission(sampan){
  const props=raidProps(sampan,camera),effects=createEffects(props.root)
  let state=null,heard=newCaptions(),captionsOn=true
  const store=(()=>{try{return localStorage}catch{return null}})()
  let found=loadEndings(store)
  try{captionsOn=localStorage.getItem('keris.captions')!=='off'}catch{}
  const listen=(id,variant)=>{raidSound(id,variant);hear(heard,id,variant,state.seconds,state.boat!==null)}
  function reset(active){
    state=active?newVolley():null
    heard=newCaptions()
    document.body.classList.toggle('raid',active)
    document.body.classList.remove('ended','clean')
    $('ending').hidden=true
    $('use').hidden=true
    $('call').hidden=true
    $('lookCue').hidden=true
    if(!active)props.update(null)
    hushVolley()
    invalidateReflection()
  }
  function interact(){
    const id=act(state,camera.position.x,camera.position.z)
    if(id)listen(id)
  }
  function tick(dt){
    if(!state)return
    advance(state,dt,listen)
    const t=state.seconds
    props.update(state)
    effects(state)
    if(t>=FINISH){
      $('lookCue').hidden=true
      if($('ending').hidden){
        document.exitPointerLock?.()
        const ending=outcome(state)
        const [title,body]=ending
        text($('result'),title);text($('story'),body)
        found=recordEnding(store,found,outcomes.indexOf(ending))
        text($('marks'),marks(found))
        text($('count4'),'Endings found '+found.length+'/'+outcomes.length)
        text($('tryNext'),nextHint(found))
        document.body.classList.remove('clean')
        document.body.classList.add('ended')
        $('ending').hidden=false
        $('again').focus({preventScroll:true})
      }
      return
    }
    camera.updateMatrixWorld()
    const {x,z}=camera.position
    const g=nearby(state,x,z)
    let other
    for(const goal of goals){
      const id=goal.key
      const saved=state[id]!==null
      const label=$(id+'Text')
      const missed=!saved&&t>=LOCK
      text(label,saved?goal.done:missed?(id==='boat'?'Still moored':'Orders lost'):goal.name)
      label.classList.toggle('saved',saved);label.classList.toggle('missed',missed)
      const pin=$(id+'Pin')
      pin.hidden=saved||missed||g===goal
      if(!pin.hidden)other=project(goal,other)
    }
    const remaining=Math.ceil(t<LOCK?LOCK-t:Math.max(0,IMPACT-t))
    text($('count'),'0:'+String(remaining).padStart(2,'0'))
    text($('phase'),t<LOCK?'UNTIL THEY FIRE':'SHOT AWAY')
    $('clock').classList.toggle('danger',t>=LOCK-5)
    $('timeLeft').style.transform='scaleX('+Math.max(0,(LOCK-t)/LOCK)+')'
    const said=line(state),sfx=caption(heard,t,captionsOn)
    text($('line'),said);text($('sfx'),sfx)
    $('call').hidden=!said&&!sfx
    $('use').hidden=!g
    if(g)text($('action'),g.action)
    look()
  }
  // A quiet edge arrow towards the original berth while it is off screen.
  function look(){
    const cue=$('lookCue')
    let at=null
    if(cueWanted(state)){
      marker.set(...BERTH).applyMatrix4(camera.matrixWorldInverse)
      const m=camera.projectionMatrix.elements
      at=edgeCue(marker.toArray(),m[0],m[5],innerWidth,innerHeight)
    }
    cue.hidden=!at
    if(at)cue.style.transform='translate('+Math.round(at.x)+'px,'+Math.round(at.y)+'px) translate(-50%,-50%) rotate('+at.angle.toFixed(3)+'rad)'
  }
  return {
    reset,interact,tick,
    get captions(){return captionsOn},
    get endings(){return [...found]},
    // Render scale 1, .85, .7 maps to a full, reduced and light particle budget.
    quality(scale){effects.setDetail(scale>=1?1:scale>=.85?.6:.38)},
    set captions(on){
      captionsOn=on
      try{localStorage.setItem('keris.captions',on?'on':'off')}catch{}
    },
    get state(){return state},
    get done(){return state!==null&&state.seconds>=FINISH},
    blocks(x,z){
      return state!==null && Math.abs(x-goals[1].x)<.61 && Math.abs(z-goals[1].z)<.55
    }
  }
}
