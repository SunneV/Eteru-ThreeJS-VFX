import * as T from 'three'
import {sampleSceneFields} from './sceneFields.js'

// Historical and current socket queries share one graph and coordinate system.
// A retained anchor API reads the current clock, never a captured frame.
export function sceneSpace(schedule,{rigActors,actorInsts,actorsByName,clock}){
  const anchorDelta=new T.Vector3(),anchorBasis=new T.Quaternion()
  const shaft=new T.Vector3(),hand=new T.Vector3()
  function socketRotation(a,time,anchor,rotation,depth=0){
    const grip=resolveAnchorPoint(a.handRef,time,depth)
    if(!grip||!anchor)return rotation.identity()
    shaft.fromArray(anchor).sub(hand.fromArray(grip)).normalize()
    return rotation.setFromUnitVectors(a.localAxis,shaft)
  }
  const resolveAnchorPoint=(ref,tSample=clock.display,depth=0)=>{
    if(clock.disposed||depth>actorInsts.length)return null
    if(!ref||typeof ref!=='string')return null
    const [actorName,socketName]=ref.split('.')
    if(actorName==='stage')return clock.stage?.getAnchor?.(socketName,tSample)??[0,1.2,0]
    const rig=rigActors.get(actorName)
    if(rig)return rig.sampleSocket?rig.sampleSocket(socketName,tSample):rig.getSocket?.(socketName)??null
    const ai=actorsByName.get(actorName)
    if(!ai)return null
    const local=ai.comp?.anchors?.[socketName]??(socketName==='origin'?[0,0,0]:[0,1.2,0])
    // Sample the parent at the requested time even when the child is currently
    // invisible. A previously rendered transform would make seeking order-dependent.
    const parent=ai.spec.anchor?resolveAnchorPoint(ai.spec.anchor,tSample,depth+1):null
    const p=parent??ai.spec.position
    if(parent&&ai.localAxis){
      // Resolve the grip before borrowing scratch space (it can sample another anchor).
      const q=socketRotation(ai,tSample,parent,anchorBasis,depth+1)
      anchorDelta.fromArray(local).sub(ai.origin).multiplyScalar(ai.spec.scale).applyQuaternion(q)
      return [anchorDelta.x+p[0],anchorDelta.y+p[1],anchorDelta.z+p[2]]
    }
    const v=anchorDelta.fromArray(local).multiplyScalar(ai.spec.scale).applyQuaternion(ai.node.quaternion)
    if(parent&&ai.offset)v.sub(ai.offset)
    return [p[0]+v.x,p[1]+v.y,p[2]+v.z]
  }
  const anchorApi={
    get:(ref)=>resolveAnchorPoint(ref,clock.simulation),
    sample:(ref,tSample)=>resolveAnchorPoint(ref,tSample),
    set:()=>{}
  }
  const fieldCenter=(field,simTime)=>
    (field.anchor&&resolveAnchorPoint(field.anchor,simTime))||field.position||[0,1.5,0]
  // Sample the hand once per update. Released debris must keep its launch
  // point even if the actor keeps moving or we seek straight past release.
  const gravityField=schedule.fields.find(f=>f.type==='attractor'&&f.as===schedule.stage?.params?.gravityField)
  const gravityWindow=gravityField?.at?.map(u=>schedule.displayToSim(u*schedule.duration))
  function stageGravity(tSim){
    if(!gravityWindow)return null
    const [pullAt,releaseAt]=gravityWindow
    return {pullAt,releaseAt,center:tSim<pullAt?null:fieldCenter(gravityField,Math.min(tSim,releaseAt))}
  }
  const fieldsApi=(pos,out)=>sampleSceneFields(schedule.fields,
    clock.display/Math.max(1e-5,schedule.duration),clock.simulation,fieldCenter,pos,out)

  return {resolveAnchorPoint,socketRotation,anchorApi,stageGravity,fieldsApi}
}
