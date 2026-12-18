export const PAD=['jump','crouch','interact','eat','parry','strike','roll','run','map','pause','fly','view','throw','lamp','tool','whistle','bag','volley']
export const ACTIONS={
  jump:{name:'Jump, climb, leap, dive in',keys:['Space'],touch:'leap'},
  crouch:{name:'Crouch, dive under water, let go, go back',keys:['KeyC','ControlLeft'],touch:'crouchBtn'},
  interact:{name:'Talk, ride, take, trade (hold to reel in or force a door)',keys:['KeyE'],touch:'act'},
  eat:{name:'Eat',keys:['KeyZ'],touch:'eatBtn'},
  parry:{name:'Parry',keys:['KeyK'],touch:'parryBtn'},
  strike:{name:'Strike',keys:['KeyJ'],touch:'strikeBtn'},
  roll:{name:'Roll',keys:['KeyL'],touch:'rollBtn'},
  run:{name:'Run',keys:['ShiftLeft'],touch:'stick'},
  map:{name:'Map',keys:['Tab','KeyN'],touch:'mapBtn'},
  pause:{name:'Pause and settings',keys:['Escape','Slash'],touch:'help'},
  fly:{name:'Free camera',keys:['KeyF'],touch:'fly'},
  view:{name:'Third person view',keys:['KeyO'],touch:'view'},
  throw:{name:'Throw a stone, pepper or a torch',keys:['KeyX'],touch:'toolUse'},
  lamp:{name:'Lamp on or off at night',keys:['KeyB'],touch:'lampBtn'},
  tool:{name:'Change what you throw',keys:['KeyQ'],touch:'toolNext'},
  whistle:{name:'Whistle for your horse',keys:['KeyH'],touch:'whistle'},
  bag:{name:'Bag and saddlebags',keys:['KeyI'],touch:'bagBtn'},
  volley:{name:'Play The Third Shot',keys:['KeyV'],touch:'enter'}
}
export const KEY_LABEL={Space:'Space',KeyC:'C',ControlLeft:'Ctrl',KeyE:'E',KeyZ:'Z',KeyK:'K',KeyJ:'J',KeyL:'L',ShiftLeft:'Shift',Tab:'Tab',KeyN:'N',Escape:'Esc',Slash:'?',KeyF:'F',KeyO:'O',KeyX:'X',KeyB:'B',KeyQ:'Q',KeyH:'H',KeyI:'I',KeyV:'V'}
export const MOUSE={strike:'Click',parry:'Right-click'}
export const TOUCH_LABEL={leap:'⤒',crouchBtn:'Crouch button',act:'Action button',eatBtn:'✚',parryBtn:'Shield',strikeBtn:'Blade',rollBtn:'Roll arrow',stick:'Stick to the edge',mapBtn:'Map button',help:'?',fly:'Compass',view:'Figure',toolUse:'Tool button',lampBtn:'◐',toolNext:'⇄',whistle:'♪',bagBtn:'Bag button',enter:'Play button'}
export const GLYPHS={
  ps:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','↑','↓','←','→','PS','Touchpad'],
  xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→','Guide','Share']
}
export const glyphs=id=>/xbox|xinput|microsoft/i.test(id??'')?GLYPHS.xbox:GLYPHS.ps
export const button=(action,id)=>glyphs(id)[PAD.indexOf(action)]
