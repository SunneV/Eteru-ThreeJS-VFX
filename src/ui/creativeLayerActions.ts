import {translateTrajectory} from '../core/creativeMotion.js'
import {duplicateTrack} from '../core/creativeGroups.js'

export const MOTION_PRESETS = {
  forward: {label: 'Forward Dash', spec: p => ({mode: 'linear', from: p, to: [p[0], p[1], p[2] + 4.2], orientToPath: true, ease: 'expoOut', spinDeg: 0})},
  highArc: {label: 'Ballistic Arc', spec: p => ({mode: 'arc', from: [p[0], Math.max(0.8, p[1]), p[2] - 1.5], to: [p[0], 0.25, p[2] + 3.0], arcHeight: 2.2, swerve: 0, orientToPath: true, ease: 'cubicIn'})},
  swerveCut: {label: 'Curved Slash', spec: p => ({mode: 'arc', from: [p[0] - 1.4, Math.max(1.0, p[1]), p[2] - 1.2], to: [p[0] + 1.2, Math.max(0.8, p[1]), p[2] + 2.6], arcHeight: 0.4, swerve: 1.8, orientToPath: true, ease: 'expoOut'})},
  skyfall: {label: 'Skyfall Meteor', spec: p => ({mode: 'linear', from: [p[0] - 1.8, 5.6, p[2] - 1.8], to: [p[0], 0.05, p[2]], orientToPath: true, ease: 'cubicIn', spinDeg: 540})},
  rising: {label: 'Rising Pillar', spec: p => ({mode: 'linear', from: [p[0], 0.02, p[2]], to: [p[0], 3.4, p[2]], orientToPath: false, ease: 'cubicOut', spinDeg: 360})},
  spiralIn: {label: 'Inward Spiral', spec: p => ({mode: 'orbit', to: p, radiusStart: 2.8, radiusEnd: 0.15, turns: 2.25, arcHeight: 0.9, orientToPath: true, ease: 'cubicIn'})}
}
const identity=()=>({position:[0,0,0],rotation:[0,0,0],scale:1})

function copyEdges(layers,source,groupOnly){
  return layers.map(layer=>{
    if(layer===source||groupOnly&&layer.group!==source.group)return layer
    const envelope={...layer.envelope}
    for(const name of ['fadeIn','fadeOut','inStyle','outStyle']){
      if(source.envelope?.[name]===undefined)delete envelope[name]
      else envelope[name]=source.envelope[name]
    }
    return {...layer,envelope}
  })
}

function arraySettings(layer,action,value){
  const count=action==='quickCount'?(Number(value)||1):3
  const pattern=action==='arrayPattern'?value:count>1?'fan':'single'
  const array=layer.array?{...layer.array}:{count,pattern,radius:1.8,arcDeg:pattern==='ring'?360:90,step:1.1,stagger:.06}
  if(action==='quickCount'){
    array.count=count
    if(count>1&&(!array.pattern||array.pattern==='single'))array.pattern='fan'
    if(count===1)array.pattern='single'
  }else{
    array.pattern=pattern
    if(pattern!=='single'&&(array.count??1)<2)array.count=pattern==='ring'?6:3
    if(pattern==='ring'&&(array.arcDeg??90)<180)array.arcDeg=360
  }
  return array
}

function motionSettings(layer,mode){
  const p=layer.transform?.position??[0,1,0]
  const motion=layer.motion?{...layer.motion}:{from:p.slice(),to:[p[0],p[1],p[2]+3.5],arcHeight:1.4,orientToPath:true,ease:'smooth'}
  motion.mode=mode
  if(mode==='spline'&&!Array.isArray(motion.points)){
    motion.points=[p.slice(),[p[0]+1.4,p[1]+1.2,p[2]+1.8],[p[0],p[1],p[2]+3.8]]
  }
  return motion
}

function editLayer(source,action,arg,value){
  const layer={...source}
  switch(action){
    case 'muteLayer':layer.mute=!source.mute;break
    case 'soloLayer':layer.solo=!source.solo;break
    case 'colorRole':layer.colorRole=arg;break
    case 'dropGround':
      layer.transform??=identity()
      translateTrajectory(layer,layer,[0,.02-layer.transform.position[1],0])
      break
    case 'resetTransform':layer.transform=identity();break
    case 'quickCount':
    case 'arrayPattern':layer.array=arraySettings(source,action,arg);break
    case 'motionMode':layer.motion=motionSettings(source,arg);break
    case 'motionPreset':
      if(!Object.hasOwn(MOTION_PRESETS,arg))return
      layer.motion=MOTION_PRESETS[arg].spec(source.transform?.position?.slice()??[0,1,0])
      break
    case 'envPreset':
      layer.envelope=source.envelope?{...source.envelope}:
        {fadeIn:.04,fadeOut:.12,scalePreset:'constant',intensityPreset:'constant',decayShift:0}
      layer.envelope[arg==='scale'?'scalePreset':'intensityPreset']=value
      break
    default:return
  }
  return layer
}

// Commands never modify the installed document. Unchanged layers and their
// embedded effects stay shared until the editor installs a new snapshot.
export function layerCommand(doc,source,action,arg?,value?){
  if(!source)return
  const index=doc.layers.indexOf(source)
  if(index<0)return
  const group=source.group
  if(action==='groupSolo'&&group){
    const solo=doc.layers.some(layer=>layer.group===group&&!layer.solo)
    return {...doc,layers:doc.layers.map(layer=>({...layer,solo:solo&&layer.group===group}))}
  }
  if(action==='groupMute'&&group){
    const mute=doc.layers.some(layer=>layer.group===group&&!layer.mute)
    return {...doc,layers:doc.layers.map(layer=>layer.group===group?{...layer,mute}:layer)}
  }
  if(action==='copyEdges')return {...doc,layers:copyEdges(doc.layers,source,arg==='group')}
  if(action==='dupLayer')return duplicateTrack(doc,index)
  const layers=doc.layers.slice()
  if(action==='delLayer')layers.splice(index,1)
  else if(action==='moveOrder'){
    const target=index+(arg==='up'?-1:1)
    if(target<0||target>=layers.length)return
    layers.splice(index,1)
    layers.splice(target,0,source)
  }else{
    const edited=editLayer(source,action,arg,value)
    if(!edited)return
    layers[index]=edited
  }
  return {...doc,layers}
}
