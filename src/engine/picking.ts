import {Raycaster,Vector2} from 'three'
import {runtimeOf} from '../core/registry.js'

// The editor only intersects a dedicated solid surface, never the outer
// glow, flying fragments or decorative layers surrounding it. A kind may map
// the hit to its own coordinates (kind.pick.surface).
export function hitSurface(root,camera,s,x,y){
  let face
  root.traverse(o=>{if(o.userData.pickShield)face=o})
  if(!face)return
  const picker=new Raycaster()
  camera.updateMatrixWorld()
  face.updateWorldMatrix(true,false)
  picker.setFromCamera(new Vector2(2*x-1,1-2*y),camera)
  const hit=picker.intersectObject(face,false)[0]
  if(!hit)return
  const own=runtimeOf(s.kind).pick?.surface
  if(own)return own(s,hit.uv)
  const p=face.worldToLocal(hit.point)
  return [p.x/2,(p.y-2.73)/2,p.z]
}
