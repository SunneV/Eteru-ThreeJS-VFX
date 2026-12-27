import {Vector3} from 'three'
import {barrelProfile} from './discharge.js'
import {clamp} from './tactics.js'

function strength(event){
  if(event.type==='shot'){
    const recoil=barrelProfile[event.weapon]?.kick??.06
    return 38*recoil*(event.power??1)*Math.sqrt(event.magnitude??1)
  }
  if(event.damage>0)return 5+Math.min(8,event.damage*.24)
  return 1.6+Math.min(2.4,(event.absorbed??0)*.06)
}

// Angular motion is visual only. Keep the collision center, course and gun
// solution in tactical space. +X is the bow, +Y up, +Z starboard.
export function hullResponse(group,unit,weight){
  const angle=new Vector3(),rate=new Vector3()
  const decay=10.4/weight,frequency=8.2/weight
  const stiffness=decay*decay+frequency*frequency
  const limit=5.6/weight
  function reset(pitch){
    angle.set(0,0,pitch)
    rate.set(0,0,0)
  }
  // Exact damped spring for a held helm order, with one set of
  // coefficients for all three axes. No substeps on a slow frame.
  function step(dt,bank,pitch){
    if(dt<=0)return angle
    const e=Math.exp(-decay*dt)
    const c=e*Math.cos(frequency*dt),s=e*Math.sin(frequency*dt)/frequency
    const a=c+decay*s,b=c-decay*s,k=stiffness*s
    const x=angle.x-bank,y=angle.y,z=angle.z-pitch
    angle.set(bank+a*x+s*rate.x,a*y+s*rate.y,pitch+a*z+s*rate.z)
    rate.set(b*rate.x-k*x,b*rate.y-k*y,b*rate.z-k*z)
    return angle
  }
  // Torque = lever cross impulse. Fire pushes back through the active
  // socket. An incoming round above the keel rolls the struck side up.
  function impulse(event,other,point){
    const shot=event.type==='shot'
    if(!other||(shot&&(event.ricochet||event.wing)))return
    const center=group.position,from=point??center
    const dx=from.x-other.x,dy=from.y-(other.y??0),dz=from.z-other.z
    const distance=Math.hypot(dx,dy,dz)
    if(distance<.001)return
    const c=Math.cos(unit.heading),s=Math.sin(unit.heading)
    const fx=(c*dx+s*dz)/distance,fy=dy/distance,fz=(c*dz-s*dx)/distance
    const x=(from.x-center.x)/unit.radius,z=(from.z-center.z)/unit.radius
    const rx=c*x+s*z,rz=c*z-s*x
    const ry=point ? .1+(from.y-center.y)/unit.radius : .3
    const scale=strength(event)/(weight*weight)
    rate.x=clamp(rate.x+scale*(ry*fz-rz*fy),-limit,limit)
    rate.y=clamp(rate.y+scale*.52*(rz*fx-rx*fz),-limit*.5,limit*.5)
    rate.z=clamp(rate.z+scale*(rx*fy-ry*fx),-limit,limit)
  }
  return {reset,step,impulse}
}
