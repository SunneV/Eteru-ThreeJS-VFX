import {geometryStyle} from '../../engine/look.js'
import {LIMIT,blades,clamp,delayFraction,entropy,guided,hasTarget,localLoss,planPaths,positionAt,surfacePoint,surfaceRadius,wallCenter} from '../../core/ballistics.js'

export {LIMIT,blades,clamp,delayFraction,entropy,guided,hasTarget,positionAt,surfacePoint,surfaceRadius,wallCenter}

const memo=new WeakMap()
export function shotPlan(s){
  const key=[s.id,s.seed,s.count,s.interval,s.duration,s.aim,s.aimX,s.aimY,s.target,s.pattern,s.arrow,s.spread,s.lob,s.cadenceMode,s.variant,s.woundRadius,s.damagePerHit,s.healing].join('|')
  const old=memo.get(s)
  if(old?.key===key)return old.paths
  const paths=planPaths(s)
  memo.set(s,{key,paths})
  return paths
}
// Contact scans already have the plan for this state. Keep them on the
// same trajectory snapshot even when many shots arrive at the same time.
export function planIntegrity(paths,state,time,localX,localY){
  return clamp(1-localLoss(paths,state,time,localX,localY),0,1)
}
export function integrityAt(state,time,localX,localY){
  return planIntegrity(shotPlan(state),state,time,localX,localY)
}

// A short breakaway, then acceleration all the way through contact. The
// coefficients are shared by the GPU and chase camera. Quantization belongs
// to the pose clock, never to the individual moving pieces of the projectile.
export function flightCurve(s){
  const style=geometryStyle(s.style)
  if(style==='natural')return [.78,.34,-.12]
  if(style==='stylized')return [.36,.79,-.15]
  if(style==='toon')return [.17,.57,.26]
  return blades(s)?[.22,.65,.13]:[.185,1.08,-.265]
}
export function flightProgress(u,s,curve=flightCurve(s)){
  if(u>1)return 1+(u-1)*1.41
  const h=clamp(u,0,1),[a,b,c]=curve
  return h*(a+h*(b+c*h))
}
