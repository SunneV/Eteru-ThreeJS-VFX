import {poseRate} from './clock.js'
import {shotPlan} from '../effects/ballistics/plan.js'

// The camera owns a sampler. In native mode it never inherits an effect's
// posterization. Explicit rates and the optional "effect" setting are local
// to this cycle, so scrubbing backwards does not depend on frame history.
export function cameraRate(s){
  if(s.cameraCadence==='effect')return poseRate(s)
  const n=Number(s.cameraCadence)
  return Number.isFinite(n)&&n>0?n:0
}

export function cameraTime(s,seconds){
  const d=s.duration||1,elapsed=Math.max(0,seconds*(s.rate??1)*(s.energy??1))
  const t=(s.repeat??s.loop)?elapsed%d:Math.min(d,elapsed)
  const fps=cameraRate(s)
  // Remove remainder noise at the seam in repeated captures.
  const local=(s.repeat??s.loop)&&d-t<1e-10?0:Math.round(t*1e10)/1e10
  return fps?Math.floor(local*fps+1e-7)/fps:local
}
const shown=(u,d,fps)=>fps?Math.ceil(u*d*fps-1e-7)/(fps*d):u
export function cameraCue(s,at){
  const d=s.duration||1
  return Math.min(1,shown(shown(at,d,poseRate(s)),d,cameraRate(s)))
}

// A cut waits for the image that actually contains the hit. Ease the
// *continuous* approach over the adjacent interval instead of sampling every
// animation pose or stalling the camera on a frame just before the cut.
export function cameraPhase(s,seconds){
  const p=cameraTime(s,seconds)/(s.duration||1)
  if(!poseRate(s)||s.cameraCadence==='effect'||s.loop)return p
  let keys
  if(s.kind==='volley'){
    const path=shotPlan(s)[0]
    keys=[path.launch/s.duration,path.hit/s.duration]
  }else if(s.kind==='bastion')keys=[.36]
  else if(s.kind==='aureole')keys=[.56,.8]
  else if(s.kind==='current')keys=[s.cine?.hit,s.cine?.wave]
  else if(s.cine)keys=[s.cine.launch,s.kind==='siege'?s.phases?.[2]?.[0]:null,s.cine.hit]
  else return p
  let left=0,source=0
  for(const key of keys){
    if(!(key>source&&key<1))continue
    const right=cameraCue(s,key)
    if(p<right-1e-10)return source+(key-source)*Math.max(0,p-left)/(right-left)
    if(Math.abs(p-right)<1e-10)return key
    left=right;source=key
  }
  return left>=1?1:source+(1-source)*(p-left)/(1-left)
}
