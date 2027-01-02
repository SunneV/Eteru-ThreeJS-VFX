import {alignAngelPath,combatConfig,offset,planCombat} from '../../combat/plan.js'
import {nearest,separateWalls} from '../arena.js'

// Preserve the authored Falcon beats, root motion and palette from Combat.
// Compress only the wind-up. The dive, impact and follow-through run 1:1.
export const falcon=combatConfig({
  type:'special',variant:'angelic',seed:733,wingMotion:'falcon',wingPitch:29,
  power:'ultimate',skin:'light',camera:'cinema',compact:false,impact:'launch',force:154,
  distance:15,behavior:'scripted',motion:'step',count:1,enemies:1,defenses:['hit']
})
const template=planCombat(falcon)
const beat=template.beats[0]
const release=2.36
export const angelImpact=release+beat.angel.flight
export const angelDuration=angelImpact+beat.end-beat.angel.contact+.34

export function flightClock(age){
  return age<release?age*beat.release/release:beat.release+age-release
}

export function flightTarget(run,point){
  const {x,z}=run
  const focus=nearest(run,x,z,falcon.distance)
  const dx=(focus?.x??x)-x
  const dz=(focus?.z??z)-z
  const d=Math.hypot(dx,dz)
  const f=d<1.6?0:Math.min(1,falcon.distance/d)
  point.x=x+dx*f
  point.z=z+dz*f
  return point
}

export function beginFlight(run,cast){
  flightTarget(run,cast)
  const dx=cast.x-run.x,dz=cast.z-run.z
  const yaw=dx||dz?Math.atan2(dx,dz):Math.atan2(run.vx,run.vz)
  const target=[cast.x,.83,cast.z]
  const landing=offset(target,yaw,-1.62)
  const body={x:landing[0],z:landing[2]}
  separateWalls(run.walls,body,.46)
  const b={...beat,yaw,target,from:[run.x,0,run.z],stance:[body.x,0,body.z],angel:{...beat.angel}}
  alignAngelPath(b)
  cast.flight=b
}
