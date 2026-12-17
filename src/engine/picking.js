import {Raycaster,Vector2} from 'three'
import {surfacePoint,surfaceRadius,wallCenter} from '../effects/ballistics/plan.js'

// The editor only intersects a dedicated solid surface, never the outer
// glow, flying fragments or decorative layers surrounding it.
function targetCoords(u,v,kind){
  const square=kind==='glass'||kind==='frost'
  if((square?Math.max(Math.abs(u),Math.abs(v)):Math.hypot(u,v))>surfaceRadius)return
  return [u/2,v/2]
}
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
  if(s.kind==='volley')return targetCoords((hit.uv.x-.5)*4.72,(hit.uv.y-.5)*4.72,s.target)
  const p=face.worldToLocal(hit.point)
  return [p.x/2,(p.y-2.73)/2,p.z]
}
export function flatTarget(s,x,y){
  const v=y-wallCenter[1]
  let u=(x-wallCenter[0])/.8
  if(Math.abs(u)>3||Math.abs(v)>surfaceRadius)return
  for(let i=0;i<6;i++)u+=(x-surfacePoint(u,v,s.target)[0])/.8
  return targetCoords(u,v,s.target)
}
