import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {normalizeColorDirector,resolveRolePalette} from '../core/creativeColor.js'
import {translateTrajectory} from '../core/creativeMotion.js'
import {compositionShot} from '../engine/impactMotion.js'
import {storeFrame} from '../core/cameraKeys.js'
import {editTiming} from './creativeCues.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const deg2rad = d => +(((Number(d) || 0) * Math.PI) / 180).toFixed(4)

// Preview and commit use the same transformation. Copy only the edited
// branch so an input gesture does not clone every embedded layer.
export function editField(doc,selected,field,rawVal,{readFrame,fraction}:{readFrame?:()=>unknown,fraction?:()=>number}={}){
  const next={...doc}
  const numVal = Number(rawVal)
  if(field.startsWith('frame:')){
    const [,key,i]=field.split(':'),pose=readFrame()
    if(i!=null)pose[key][+i]=numVal
    else pose[key]=key==='ease'?rawVal:numVal
    next.cameraTrack=storeFrame(compositionShot(next),fraction(),pose)
  }else if(field.startsWith('beat:')||field.startsWith('cue:')){
    const list=field.startsWith('beat:')?'beats':field.split(':')[1]
    next[list]=doc[list].map(value=>({...value}))
    editTiming(next,field,rawVal)
  }else if(field.startsWith('shot:')){
    const key=field.slice(5)
    const shot=compositionShot(next)
    if(key==='at')shot.at=clamp(numVal/next.duration,.01,.99)
    else shot[key]=key==='fov'?numVal:key==='holdMs'?Math.round(numVal):numVal/100
    next.cameraTrack=shot
  } else if (field.startsWith('dir:')) {
    const key = field.slice(4)
    next.colorDirector = {...normalizeColorDirector(next.colorDirector, next.palette), enabled: true}
    next.colorDirector[key] = +numVal.toFixed(3)
    next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
  } else if (field === 'docName') {
    next.name = String(rawVal).trim().slice(0,120) || next.name
  } else if (field === 'docDuration') {
    next.duration = +clamp(numVal, 0.1, 120).toFixed(2)
  } else if (field === 'docLoop') {
    next.loop = Boolean(rawVal)
  }else if(selected){
    const layers=doc.layers.slice(),index=layers.indexOf(selected)
    if(index<0)return doc
    next.layers=layers
    const layer=layers[index]={...selected}
    updateLayer(next,layer,field,rawVal)
  }
  return next
}

function copyTransform(layer){
  return layer.transform?{...layer.transform}:{position:[0,0,0],rotation:[0,0,0],scale:1}
}

function updateLayer(next,layer,field,rawVal){
  const numVal=Number(rawVal)
  if (field.startsWith('pos:')) {
    const axis = Number(field.split(':')[1])
    layer.transform = copyTransform(layer)
    const shift=[0,0,0]
    shift[axis]=+numVal.toFixed(3)-(layer.transform.position?.[axis]??0)
    translateTrajectory(layer,layer,shift)
  } else if (field.startsWith('rot:')) {
    const axis = Number(field.split(':')[1])
    layer.transform = copyTransform(layer)
    layer.transform.rotation=layer.transform.rotation?.slice()??[0,0,0]
    layer.transform.rotation[axis] = deg2rad(numVal)
  } else if (field === 'scale') {
    layer.transform = copyTransform(layer)
    layer.transform.scale = +clamp(numVal, 0.05, 8).toFixed(3)
  } else if (field === 'winStart') {
    const dur = Math.max(0.1, next.duration || 4)
    const end = layer.at?.[1] ?? 1
    layer.at = [+clamp(numVal / dur, 0, end - 0.02).toFixed(4), end]
  } else if (field === 'winEnd') {
    const dur = Math.max(0.1, next.duration || 4)
    const start = layer.at?.[0] ?? 0
    layer.at = [start, +clamp(numVal / dur, start + 0.02, 1).toFixed(4)]
  } else if (field === 'speed') {
    layer.speed = +clamp(numVal, 0.1, 8).toFixed(2)
  } else if (field === 'beatAnchor') {
    if (!rawVal) delete layer.beatAnchor
    else layer.beatAnchor = String(rawVal)
  } else if (field === 'anchorSocket') {
    if (!rawVal) delete layer.anchor
    else layer.anchor = String(rawVal)
  } else if (field.startsWith('arr:')) {
    const key = field.slice(4)
    layer.array = layer.array ? {...layer.array} : {count: 2, pattern: 'fan', radius: 1.8, arcDeg: 90, step: 1.1, stagger: 0.06}
    layer.array[key] = key === 'count' ? Math.round(clamp(numVal, 1, 24)) : +numVal.toFixed(3)
    if (key === 'count' && layer.array.count > 1 && layer.array.pattern === 'single') layer.array.pattern = 'fan'
  } else if (field.startsWith('mot:')) {
    const key = field.slice(4)
    const p = layer.transform?.position ?? [0, 1, 0]
    layer.motion = layer.motion ? {...layer.motion} : {mode: 'linear', from: p.slice(), to: [p[0], p[1], p[2] + 3], arcHeight: 1.4, orientToPath: true, ease: 'smooth'}
    if (key === 'ease'||key==='frontAxis') layer.motion[key] = String(rawVal)
    else if (key === 'orientToPath'||key==='bend') layer.motion[key] = Boolean(rawVal)
    else if (key.startsWith('to:')) {
      layer.motion.to = layer.motion.to?.slice() ?? [p[0], p[1], p[2] + 3]
      layer.motion.to[Number(key.split(':')[1])] = +numVal.toFixed(3)
    } else if (key.startsWith('from:')) {
      layer.motion.from = layer.motion.from?.slice() ?? p.slice()
      layer.motion.from[Number(key.split(':')[1])] = +numVal.toFixed(3)
    } else {
      layer.motion[key] = +numVal.toFixed(3)
    }
  } else if (field.startsWith('edge:')) {
    const [,edge,attr]=field.split(':')
    const [a,b]=layer.at??[0,1]
    const span=(b-a)*next.duration
    const key=edge==='in'?'fadeIn':'fadeOut'
    const env=layer.envelope={...layer.envelope}
    if(attr==='style'){
      env[edge+'Style']=rawVal==='off'?'smooth':rawVal
      env[key]=rawVal==='off'?0:env[key]||.15
    }else env[key]=+clamp(numVal/span,0,.95).toFixed(6)
  } else if (field.startsWith('env:')) {
    const key = field.slice(4)
    layer.envelope = layer.envelope ? {...layer.envelope} : {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0}
    layer.envelope[key] = +numVal.toFixed(3)
  } else if (field.startsWith('blkParam:')) {
    const key = field.slice(9)
    if (layer.effect?.render) {
      const render=layer.effect.render
      layer.effect={...layer.effect,render:{...render,params:{...render.params}}}
      const spec = BLOCK_BY_ID[layer.effect.render.kind]?.params?.[key]
      if (spec?.type === 'boolean') layer.effect.render.params[key] = Boolean(rawVal)
      else if (spec?.type === 'string') layer.effect.render.params[key] = String(rawVal)
      else if (spec?.type === 'integer') layer.effect.render.params[key] = Math.round(numVal)
      else layer.effect.render.params[key] = +numVal.toFixed(3)
    }
  } else if (field.startsWith('layerColor:') && layer?.effect) {
    const idx = Number(field.split(':')[1])
    layer.colorRole = 'locked'
    const palette=layer.effect.palette??next.palette??['#201438','#ff7722','#fff4d0']
    layer.effect={...layer.effect,palette:palette.slice()}
    layer.effect.palette[idx] = String(rawVal)
  }
}
