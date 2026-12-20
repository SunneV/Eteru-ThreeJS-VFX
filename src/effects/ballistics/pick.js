// Aiming a volley: clicks on the target wall set the focus point. Only the
// dedicated solid surface counts, never glow or fragments around it.
import {surfacePoint,surfaceRadius,wallCenter,hasTarget} from './plan.js'

const squareTargets=new Set(['glass','frost'])
function targetCoords(u,v,target){
  const square=squareTargets.has(target)
  if((square?Math.max(Math.abs(u),Math.abs(v)):Math.hypot(u,v))>surfaceRadius)return
  return [u/2,v/2]
}
export function flatTarget(s,x,y){
  const v=y-wallCenter[1]
  let u=(x-wallCenter[0])/.8
  if(Math.abs(u)>3||Math.abs(v)>surfaceRadius)return
  for(let i=0;i<6;i++)u+=(x-surfacePoint(u,v,s.target)[0])/.8
  return targetCoords(u,v,s.target)
}
export const volleyPick={active:hasTarget,limit:1.07,flat:flatTarget,
  surface:(s,uv)=>targetCoords((uv.x-.5)*4.72,(uv.y-.5)*4.72,s.target),
  aim:(s,x,y)=>[{aim:'focus',aimX:x,aimY:y},0]}
