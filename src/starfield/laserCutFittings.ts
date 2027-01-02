import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {stoppedRings} from '../combat/space/rotors.js'
import {disposeTree} from '../core/dispose.js'

// Lights have no surface shading. Preserve nozzle coordinates in the same
// three channels as the hull normals so the drive fades from its hot core.
export function dyingLights(actor){
  const lamps=actor.group.children.find(o=>o.name.endsWith('running lights'))
  if(!lamps)return
  const {position,color,nozzle}=lamps.geometry.attributes
  const normal=new T.BufferAttribute(new Float32Array(3*position.count),3)
  for(let i=0;i<position.count;i++){
    if(nozzle?.getW(i)>0)normal.setXYZ(i,nozzle.getX(i),nozzle.getY(i),1)
    else normal.setXYZ(i,0,0,-1)
  }
  return {attributes:{position,color,normal}}
}

// The live drive is batched across ships. Bake its compact resting pose in
// local space during preparation, before that instance leaves the fleet.
export function frozenRings(actor){
  if(!actor.unit)return
  const root=new T.Group(),frame={group:new T.Group(),unit:actor.unit}
  const tick=stoppedRings(root,frame,{rate:1,config:{compact:true,seed:actor.plan.config.seed}})
  if(!tick)return
  tick(0)
  const [mesh]=root.children
  const {position,normal,color,drive}=(mesh as RenderNode).geometry.attributes
  const length=position.count,ends=[],attributes:Record<string,import('three').BufferAttribute>={}
  for(const name of ['position','normal','color'])
    attributes[name]=new T.BufferAttribute(new Float32Array(3*length*mesh.count),3)
  const matrix=new T.Matrix4(),v=new T.Vector3(),shade=new T.Vector3()
  for(let i=0;i<mesh.count;i++){
    ;(mesh as RenderNode).getMatrixAt(i,matrix)
    const wheel=drive?.getX(i)??0
    for(let j=0;j<length;j++){
      const index=i*length+j
      v.fromBufferAttribute(position,j)
      if(wheel){
        const r=Math.hypot(v.x,v.y)
        const scale=wheel>0?.53+.47/r:r<.6?.69/r:1
        v.x*=scale;v.y*=scale
      }
      v.applyMatrix4(matrix)
      attributes.position.setXYZ(index,v.x,v.y,v.z)
      v.fromBufferAttribute(normal,j).transformDirection(matrix)
      attributes.normal.setXYZ(index,v.x,v.y,v.z)
      shade.fromBufferAttribute(color,j)
      if(wheel&&shade.z>.73)shade.set(wheel>0?.29:.12,wheel>0?.12:.64,.95)
      attributes.color.setXYZ(index,shade.x,shade.y,shade.z)
    }
    ends.push((i+1)*length)
  }
  disposeTree(root)
  return {attributes,ends}
}
