import * as T from 'three'
import {clipPeak,sampleSocket} from '../../actors/index.js'
import {bladeWake} from '../../combat/bladeFlight.js'
import {SWING_HALF_SPAN} from '../swings.js'

// Bake the three knight clips once. Sampling the grip rig gives the same
// blade sweep at 30 and 144 Hz, including frames skipped during hit stop.
const subdivisions=18
const clips=new Map()
function track(clip){
  if(clips.has(clip))return clips.get(clip)
  const spec={style:'knight',weapon:'sword',motions:[{clip,at:[0,1]}]}
  const peak=clipPeak(clip)
  const path=Array.from({length:subdivisions+1},(_,i)=>{
    const phase=peak+SWING_HALF_SPAN*(2*i/subdivisions-1)
    return {
      base:new T.Vector3().fromArray(sampleSocket(spec,'weapon_base',phase,1)),
      tip:new T.Vector3().fromArray(sampleSocket(spec,'weapon_tip',phase,1))
    }
  })
  clips.set(clip,path)
  return path
}

export function physicalWake(root,colors,emit){
  const node=new T.Group()
  root.add(node)
  const wake=bladeWake(node,colors,0,emit,true)
  const rotation=new T.Matrix4()
  const sockets={weapon_base:{matrixWorld:new T.Matrix4()},weapon_tip:{matrixWorld:new T.Matrix4()}}
  const actor={rig:{sockets}}
  const path=Array.from({length:subdivisions+1},()=>({base:new T.Vector3(),tip:new T.Vector3()}))
  const beat={i:0,power:.91,path,cutStart:0,cutEnd:0}
  // Keep the afterglow proportional to the swing even under attack haste.
  const scale=.64
  return (swing,base?,tip?,lod?)=>{
    node.visible=false
    if(!swing||lod<1)return
    const {clip}=swing.pattern
    const phase=swing.age/swing.profile.swingDuration
    const peak=clipPeak(clip)
    const samples=track(clip)
    if(phase<=peak-SWING_HALF_SPAN||phase>.96)return
    rotation.makeRotationY(swing.angle)
    for(let i=0;i<path.length;i++){
      path[i].base.copy(samples[i].base).applyMatrix4(rotation)
      path[i].tip.copy(samples[i].tip).applyMatrix4(rotation)
    }
    beat.cutStart=(peak-SWING_HALF_SPAN)*scale
    beat.cutEnd=(peak+SWING_HALF_SPAN)*scale
    sockets.weapon_base.matrixWorld.setPosition(base)
    sockets.weapon_tip.matrixWorld.setPosition(tip)
    node.visible=true
    wake(phase*scale,beat,actor)
  }
}
