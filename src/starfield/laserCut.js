import * as T from 'three'
import {smooth,stream} from '../combat/math.js'
import {classes} from '../combat/space/classes.js'
import {collapse,girth,hush,isCapital,mannerOf} from '../combat/space/finale.js'
import {nova} from '../combat/space/nova.js'
import {spall} from '../combat/space/rupture.js'
import {splitHull} from './laserCutGeometry.js'
import {splitSteel} from './laserCutSteel.js'
import {cutStreak} from './laserCutStreak.js'

function halves(data,uniforms,big){
  const turn=new T.Quaternion(),roll=new T.Quaternion()
  const pivot=new T.Vector3(),position=new T.Vector3(),one=new T.Vector3(1,1,1)
  const {normal,across,along,offset}=data
  const size=uniforms.radius.value,duration=uniforms.duration.value
  return (time,core)=>{
    const sweep=smooth((time-.65*duration)/(.78*duration))
    const part=smooth((time-duration)/(big?1.09:.35))
    const t=Math.max(0,core),wave=1-Math.exp(-t*(big?2.45:4.7))
    const separation=size*(.037*sweep+.151*part+.23*wave+(big?.093:.33)*t)
    const rotation=.024*sweep+.106*part+.169*wave+(big?.051:.28)*t
    for(let i=0;i<2;i++){
      const sign=i?1:-1
      pivot.copy(normal).multiplyScalar(offset+sign*size*.29)
      turn.setFromAxisAngle(across,(i?-.92:-.64)*rotation)
      roll.setFromAxisAngle(along,sign*rotation*(i?.86:.57))
      turn.multiply(roll)
      position.copy(pivot).negate().applyQuaternion(turn).add(pivot)
        .addScaledVector(normal,sign*separation)
        .addScaledVector(across,sign*separation*.14)
        .addScaledVector(along,-sign*separation*.11)
      uniforms.pieces.value[i].compose(position,turn,one)
    }
  }
}

const cell=value=>({value})

// Prepare the real split and every emitter once. The holder captures the
// final ship attitude; drift is supplied in that local frame at the kill.
export function laserCut(holder,actor,drift){
  const {key,id}=actor.unit,spec=classes[key]
  const big=isCapital(key),manner=mannerOf(key)
  const random=stream(actor.plan.config.seed,1973+id)
  const length=collapse(key),radius=girth(key)
  const duration=big?.265:.142
  const group=new T.Group()
  group.name=spec.name+' · laser bisection'
  const data=splitHull(actor)
  const {normal,across,along,offset,bounds}=data
  const uniforms={
    time:cell(0),core:cell(-length),quiet:cell(1),life:cell(1),
    radius:cell(radius),offset:cell(offset),plane:cell(normal),across:cell(across),along:cell(along),
    duration:cell(duration),pieces:cell([new T.Matrix4(),new T.Matrix4()]),
    burn:cell(new T.Color('#ff4c11')),heat:cell(new T.Color('#ffcf7e')),
    limits:cell(new T.Vector2(bounds.min.y-.23*radius,bounds.max.y+.23*radius))
  }
  const motion=halves(data,uniforms,big)
  const hull=new T.Mesh(data.geometry,splitSteel(uniforms))
  hull.name='Bisected armor and exposed bulkheads'
  const context={spec,manner,random,compact:true,impact:null,big,length,size:.58*radius}
  const blade=cutStreak(data,uniforms,context)
  group.add(hull,blade)
  const shared={time:uniforms.time,core:uniforms.core}
  const spray=spall(group,shared,data.debris,context)
  const burst=nova(group,shared,context)
  group.traverse(o=>{o.frustumCulled=false})
  holder.add(group)
  return elapsed=>{
    group.visible=elapsed>=0&&(big||elapsed<3.1)
    if(!group.visible)return
    const core=elapsed-length
    group.position.copy(drift).multiplyScalar(elapsed)
    uniforms.time.value=elapsed
    uniforms.core.value=core
    uniforms.quiet.value=1-.78*hush(core)
    uniforms.life.value=big?1:1-smooth((elapsed-2.25)/.85)
    motion(elapsed,core)
    blade.visible=core<2.8
    spray.visible=core<5.6
    burst.visible=core>-.43&&core<3.35
  }
}
