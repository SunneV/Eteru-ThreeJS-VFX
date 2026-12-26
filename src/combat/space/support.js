import {poseOf} from './stance.js'
import * as T from 'three'
import {smooth,stream} from '../math.js'
import {contactPoint} from './flight.js'
import {muzzleAt} from './hardpoints.js'
import {armorPoint,nearMiss,protectedAt} from './screenShots.js'

const vec=()=>new T.Vector3(),zero=vec()

// Each auxiliary volley belongs to a scheduled attack. Use the same
// armor, shield hole, time of flight and misses as the fighter screen.
function rangeShot(plan,actors,actor,gun,target,launch,miss,random){
  const center=vec(),attitude=new T.Quaternion(),position=vec(),quaternion=new T.Quaternion()
  actor.flight.at(launch,position,quaternion)
  target.flight.at(launch,center)
  const pivot=gun.pivot.clone().applyQuaternion(quaternion).add(position)
  const seconds=Math.min(.91,.18+pivot.distanceTo(center)*.012)
  const contact=launch+seconds/plan.rate
  if(contact>=Math.min(target.unit.destroyed,plan.duration)||launch>=actor.unit.destroyed)return
  target.flight.at(contact,center,attitude)
  const origin=pivot.clone().sub(center).applyQuaternion(attitude.clone().invert())
  if(origin.clone().divide(target.radii).length()<1.2)return
  const local=vec(),normal=vec()
  let outcome
  if(miss){
    if(!nearMiss(origin,target.radii,random()>.5?1:-1,local))return
    outcome='miss'
  }else{
    const aim=vec().set(.61*(random()-.5),.31*(random()-.5),.43*(random()-.5)).multiply(target.radii)
    contactPoint(origin,aim,zero,target.radii,local,normal)
    if(protectedAt(plan,actors,target,contact,center,attitude,local))outcome='shield'
    else{
      const plate=new T.Mesh(target.armor.geometry,target.armor.material)
      const hit=armorPoint(plate,origin,aim)??armorPoint(plate,origin,zero)
      if(!hit)return
      local.copy(hit.point)
      normal.copy(hit.face.normal)
      if(normal.dot(origin)<0)normal.negate()
      outcome='hull'
    }
  }
  const to=local.clone().applyQuaternion(attitude).add(center)
  const from=muzzleAt(gun,{position,quaternion},to,0,vec())
  const pilot={index:gun.slot,launch}
  return {from,to,launch,contact,outcome,target,local,normal,cover:true,left:actor.unit.left,pilot}
}

export function supportingFire(plan,actors){
  const {config:c,rate}=plan,events=[]
  if(!['line','broadside','orbit','eclipse','evasion'].includes(poseOf(c)))return events
  const side=poseOf(c)==='broadside'
  for(const actor of actors){
    const {guns,unit}=actor
    const mounts=guns.filter(g=>!g.cover&&!g.orders.length&&(!side||!g.battery||g.pivot.z>0))
    if(!mounts.length)continue
    for(const salvo of unit.outgoing){
      const random=stream(c.seed,17711+salvo.id)
      const target=actors[salvo.target]
      const count=Math.min(side?5:poseOf(c)==='eclipse'?4:2,mounts.length)
      for(let i=0;i<count;i++){
        const gun=mounts[(i+2*salvo.round+salvo.gun)%mounts.length]
        const launch=salvo.launch+(-.46+.22*i+.15*random())/rate
        if(gun.support&&launch<gun.support.orders.at(-1).launch+.39/rate)continue
        const shot=rangeShot(plan,actors,actor,gun,target,launch,(i+salvo.round)%3===1,random)
        if(!shot)continue
        gun.support??={orders:[],aim:vec(),pulse:0}
        gun.support.orders.push(shot)
        events.push(shot)
      }
    }
  }
  return events
}

export function supportSlew(gun,t,rate){
  const {orders,aim}=gun.support
  const last=orders.findLast(shot=>t>=shot.launch)
  const next=orders.find(shot=>t<shot.launch)
  aim.copy((last??next).to)
  if(next&&last)aim.lerp(next.to,smooth((t-last.launch)/(next.launch-last.launch)))
  const age=last?(t-last.launch)*rate:Infinity
  gun.support.pulse=age<.43?Math.min(1,age/.028)*Math.exp(-Math.max(0,age-.028)*11):0
  return smooth(1-((orders[0].launch-t)*rate-.145)/1.19)
}
