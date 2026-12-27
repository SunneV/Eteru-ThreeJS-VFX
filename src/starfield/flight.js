import {classes} from '../combat/space/classes.js'
import {initialPower,limits,repairState} from './power.js'
import {clearLanes} from './avoidance.js'
import {angleTo,bearing,clamp,degrees,distance,wrap} from './tactics.js'

export const boundary=71

export function pilot(spec,id,count){
  const enemy=id!==0
  const {radii}=classes[spec.key]
  const radius=Math.max(radii[0],radii[2])*.81
  return {id,spec,key:spec.key,radius,hp:spec.hp,energy:spec.capacity,
    sectors:Array(6).fill(spec.shield),cool:Array(6).fill(0),flash:Array(6).fill(0),
    wait:Object.fromEntries(spec.arms.map((name,i)=>[name,enemy?1.2+.67*id+i*.55:i*.29])),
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
  unit.throttle=disengage?.93:d>reach?.67:lining?.07:.58
  if(disengage)return line+hand*1.98
  return line+orbit+offset
}

function autoCourse(battle,unit,target){
  const {steer,course,broadside}=battle
  if(steer)return unit.heading+steer*1.3
  if(course!==null)return course
  let desired=angleTo(unit,target)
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

function advance(battle,unit,target,dt){
  if(!target)return
  const {spec}=unit,enemy=unit.id!==0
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
  const {speed,turn:turnRate}=limits(unit)
  const maxTurn=degrees*turnRate
  const turn=clamp(wrap(desired-unit.heading)*1.95,-maxTurn,maxTurn)
  unit.turn=clamp(unit.turn+(turn-unit.turn)*Math.min(1,dt*(2.9+spec.turn*.06)),-maxTurn,maxTurn)
  unit.heading=wrap(unit.heading+unit.turn*dt)
  const order=speed*unit.throttle
  unit.velocity+=(order-unit.velocity)*Math.min(1,dt*(.52+spec.turn*.024))
  unit.x+=Math.cos(unit.heading)*unit.velocity*dt
  unit.z+=Math.sin(unit.heading)*unit.velocity*dt
}

export function navigate(battle,dt){
  const list=battle.units
  for(const unit of list)if(unit.hp>0)advance(battle,unit,list[unit.id?0:battle.target],dt)
  clearLanes(list,dt)
}
