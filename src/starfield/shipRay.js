import {classes} from '../combat/space/classes.js'
import {facing} from './tactics.js'

// Transform the ray into hull axes, then scale it into a unit sphere.
// The direction is unit length in world space, so t is a world distance.
export function hullEntry(unit,origin,direction){
  const radii=classes[unit.key]?.radii
  const [a,b,c]=radii??[unit.radius,unit.rise,unit.radius]
  const angle=unit.heading??0,co=Math.cos(angle),si=Math.sin(angle)
  const x=origin.x-unit.x,y=(origin.y??0)-(unit.y??0),z=origin.z-unit.z
  const h=(x*co+z*si)/a,k=(z*co-x*si)/c,v=y/b
  const dx=(direction.x*co+direction.z*si)/a,dz=(direction.z*co-direction.x*si)/c
  const dy=(direction.y??0)/b
  const speed=dx*dx+dy*dy+dz*dz,dot=h*dx+v*dy+k*dz,d2=h*h+v*v+k*k
  function entry(scale){
    const gap=d2-scale*scale
    if(gap<=0)return 0
    const det=dot*dot-speed*gap
    return dot<0&&det>=0?gap/(-dot+Math.sqrt(det)):Infinity
  }
  const shell=entry(1)
  if(!radii||!Number.isFinite(shell))return shell
  if(unit.shields){
    const point={x:origin.x+direction.x*shell,z:origin.z+direction.z*shell}
    if(unit.sectors?.[facing(unit,point)]>0)return shell
  }
  return entry(.81)
}

// A manual ray selects a particular point on the moving vessel. Keep
// that bearing in ship space while the projectile crosses the belt.
export function localContact(unit,point){
  const co=Math.cos(unit.heading),si=Math.sin(unit.heading)
  const x=point.x-unit.x,z=point.z-unit.z
  return {x:x*co+z*si,y:point.y-unit.y,z:z*co-x*si}
}

export function contactPoint(unit,local){
  const co=Math.cos(unit.heading),si=Math.sin(unit.heading)
  return {x:unit.x+local.x*co-local.z*si,y:unit.y+local.y,z:unit.z+local.x*si+local.z*co}
}
