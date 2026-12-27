import {classes} from '../combat/space/classes.js'
import {initialPower,limits,repairState} from './power.js'
import {clearLanes} from './avoidance.js'
import {approachThrottle,updateApproach} from './approach.js'
import {angleTo,bearing,clamp,degrees,distance,wrap} from './tactics.js'

export const boundary=71

export function pilot(spec,id,count){
  const enemy=id!==0
  const {radii}=classes[spec.key]
  const radius=Math.max(radii[0],radii[2])*.81
  return {id,spec,key:spec.key,radius,hp:spec.hp,energy:spec.capacity,
    sectors:Array(6).fill(spec.shield),cool:Array(6).fill(0),flash:Array(6).fill(0),
    wait:Object.fromEntries(spec.loadout.map((gun,i)=>[gun.id??gun.key,enemy?1.2+.67*id+i*.55:i*.29])),
    faults:{},
    x:enemy?20+Math.abs(id-1)*5:-22,z:enemy?(id-(count+1)/2)*19:0,
    y:0,climb:0,lane:0,rise:radii[1],routing:initialPower(enemy?'red':'yellow'),reserve:0,
    repair:enemy?null:repairState({spec}),
    heading:enemy?Math.PI:0,turn:0,throttle:enemy?.59:.54,velocity:spec.speed*.26,
    alert:enemy?'red':'yellow',shields:true,warm:0,scan:0,scanned:0,boost:0,
    recoil:0,gate:0,sortie:spec.wings?3.1+id:Infinity,wingTime:-100,deadAt:Infinity}
}

function enemyCourse(unit,target,battle){
  const d=distance(unit,target),hand=unit.id%2===1?1:-1
  if(unit.lock){
    unit.throttle=.17
    return angleTo(unit,unit.lock)
  }
  const line=angleTo(unit,target)
  const reach=unit.spec.arms.includes('rail')?33:unit.spec.wings?28:21
  const opening=(battle.time+unit.id*2.7)%16
  // Schedule a straight firing run before shearing away. A rail ship
  // loses its target completely if it keeps circling during the volley.
  const lining=opening<8.8||unit.spec.arms.includes('rail')&&unit.wait.rail<1.6
  const orbit=hand*clamp((reach+9-d)*.064,0,1.16)*(lining?.055:1)
  const offset=Math.sin(battle.time*.32+unit.id*2.7)*.20
  const close=unit.radius+target.radius+4
  const disengage=d<close&&Math.abs(bearing(unit,target))>1.17
  unit.throttle=disengage?.93:d>reach?approachThrottle:lining?.07:.58
  if(disengage)return line+hand*1.98
  return line+orbit+offset
}

function autoCourse(battle,unit,target){
  const {steer,course,broadside}=battle
  if(steer)return unit.heading+steer*1.3
  if(course!==null)return course
  let desired=angleTo(unit,target)
  if(battle.standoff){
    const order=battle.standoff
    const {reach,center,slot}=order,gun=unit.spec.loadout[slot]
    const distanceTo=distance(unit,target),gap=distanceTo-reach
    // Hold the firing line while a contact closes. At a very short range,
    // take a single evasive leg and turn back before leaving the envelope.
    const inner=Math.max(gun.min+1.6,unit.radius+target.radius+2,reach*.38)
    const forward=Math.abs(center)<1.12
    if(forward&&distanceTo<inner&&!order.evasion&&battle.time>=(order.until??0)){
      order.evasion=battle.time+Math.min(7,3+reach*.08)
      order.hand=Math.sign(bearing(unit,target))||1
    }
    if(order.evasion){
      if(distanceTo<Math.max(inner+4,reach*.75)&&battle.time<order.evasion){
        unit.throttle=.72
        return desired-order.hand*2.35
      }
      order.evasion=0
      order.until=battle.time+8
    }
    const turnIn=clamp(1-Math.max(0,gap-1)/7,0,1)
    const flank=Math.abs(Math.sin(center))
    unit.throttle=clamp(gap*.115+flank*.35,forward?0:.32,.8)
    return desired-center*turnIn
  }
  if(broadside){
    const offset=clamp(.5+(21-distance(unit,target))*.013,.31,.66)
    desired-=Math.sign(bearing(unit,target)||1)*Math.PI*offset
  }
  if(battle.cruise){
    const gap=distance(unit,target)
    const stop=Math.max(unit.radius+target.radius+6,unit.spec.wings?26:21)
    unit.throttle=clamp((gap-stop)*.087,broadside?.59:0,.81)
  }
  return desired
}

function helm(unit,desired,dt){
  const mass=classes[unit.key].mass
  const initial=unit.velocity
  const {speed}=limits(unit)
  const coast=Math.min(1,initial/speed)
  const braking=unit.throttle*speed<initial
  const inertia=(braking?.39:.43)+mass*.16+coast*coast*.28
  unit.velocity+=(unit.throttle*speed-initial)*-Math.expm1(-dt/inertia)

  const maximum=degrees*limits(unit).turn
  const ramp=.17+.088*mass+.23*coast*coast
  const acceleration=maximum/ramp
  const step=acceleration*dt
  const error=wrap(desired-unit.heading)
  const gap=Math.abs(error)
  // The chosen rate must leave enough angle to brake on the next step:
  // rate * dt + rate² / (2 * acceleration) <= remaining angle.
  const safe=Math.sqrt(step*step+2*acceleration*gap)-step
  const direction=gap>Math.PI-1e-9&&unit.turn?Math.sign(unit.turn):Math.sign(error)
  const order=direction*Math.min(maximum,safe)
  const rate=unit.turn+clamp(order-unit.turn,-step,step)
  unit.turn=clamp(rate,-maximum,maximum)
  let delta=unit.turn*dt
  if(gap<1e-8||delta*error>0&&Math.abs(delta)>=gap){
    delta=error
    unit.turn=0
  }
  const mid=unit.heading+delta*.5
  const path=(initial+unit.velocity)*dt*.5
  unit.x+=Math.cos(mid)*path
  unit.z+=Math.sin(mid)*path
  unit.heading=wrap(unit.heading+delta)
}

function advance(battle,unit,target,dt){
  if(!target)return
  const enemy=unit.id!==0
  const edge=Math.hypot(unit.x,unit.z)
  let desired=enemy?enemyCourse(unit,target,battle):autoCourse(battle,unit,target)
  if(edge>boundary-3)unit.inbound=true
  if(unit.inbound){
    desired=Math.atan2(-unit.z,-unit.x)
    if(edge<boundary-15){
      unit.inbound=false
      if(!enemy&&battle.course!==null)battle.course=unit.heading
    }
  }
  helm(unit,desired,dt)
}

export function navigate(battle,dt){
  const list=battle.units
  for(const unit of list)if(unit.hp>0)advance(battle,unit,list[unit.id?0:battle.target],dt)
  clearLanes(list,dt)
  updateApproach(battle,dt)
}
