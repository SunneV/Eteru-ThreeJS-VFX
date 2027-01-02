import {classes} from '../combat/space/classes.js'
import {initialPower,limits,repairState} from './power.js'
import {clearLanes} from './avoidance.js'
import {maneuver,turnGain} from './maneuver.js'
import {skirtRocks} from './rockPilot.js'
import {boundary,updateApproach} from './approach.js'
import {enemyCourse} from './doctrine.js'
import {flakPorts} from './pointDefense.js'
import {flightDeck} from './squadrons.js'
import {angleTo,bearing,clamp,degrees,distance,wrap} from './tactics.js'

interface FlightState {
  flashAt?:number
  batteryPower?:number
  lock?:{gun:unknown,at:number,seconds:number,x:number,y:number,z:number}
  inbound?:boolean
  wingTarget?:number
  course?:number
  contacts?:unknown[]
  detour?:{rock:number,hand:number}
  blockedBy?:number
  blockedUntil?:number
  fromX?:number
}


export {boundary}

// Keep ordinary pursuit inside the overlapping firing bands. A captain
// wanting to favor one battery can still order a precise stand-off.
function pursuitRange(spec){
  if(!spec.loadout.length)return 32
  let near=0,far=Infinity
  for(const gun of spec.loadout){
    near=Math.max(near,gun.min)
    far=Math.min(far,gun.range)
  }
  // Allow for small radial errors in an orbit. When the overlap itself
  // is narrower than four kilometres, steer for the middle of the band.
  const middle=(near+far)*.5
  return Math.max(middle,Math.min(far-2,spec.wings?38:29))
}

export function pilot(spec,id,count){
  const enemy=id!==0
  const {radii}=classes[spec.key]
  const radius=Math.max(radii[0],radii[2])*.81
  const result={id,spec,key:spec.key,radius,hp:spec.hp,energy:spec.capacity,pursuitRange:pursuitRange(spec),
    sectors:Array(6).fill(spec.shield),cool:Array(6).fill(0),flash:Array(6).fill(0),
    wait:Object.fromEntries(spec.loadout.map((gun,i)=>[gun.id??gun.key,enemy?1.2+.67*id+i*.55:i*.29])),
    faults:{} as Record<string,number>,hangar:flightDeck(spec),ports:flakPorts(spec),flakWait:0,
    x:enemy?20+Math.abs(id-1)*5:-22,z:enemy?(id-(count+1)/2)*19:0,
    y:0,climb:0,lane:0,rise:radii[1],slideX:0,slideZ:0,routing:initialPower(enemy?'red':'yellow'),reserve:0,
    repair:enemy?null:repairState({spec}),
    heading:enemy?Math.PI:0,turn:0,throttle:enemy?.59:.54,velocity:spec.speed*.26,
    alert:enemy?'red':'yellow',shields:true,warm:0,scan:0,scanned:0,boost:0,
    jetTurn:0,jetWait:0,jetHeld:0,jetSide:0,jetArmed:true,jetBurn:0,
    recoil:0,gate:0,sortie:spec.wings?3.1+id:Infinity,wingTime:-100,deadAt:Infinity}
  return result as typeof result & FlightState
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
  const cruiseRange=Math.max(unit.radius+target.radius+6,unit.pursuitRange)
  if(broadside){
    const offset=clamp(.5+(cruiseRange-distance(unit,target))*.013,.31,.66)
    desired-=Math.sign(bearing(unit,target)||1)*Math.PI*offset
  }
  if(battle.cruise){
    const gap=distance(unit,target)
    // Keep moving through the firing run, bleeding off the last bit
    // of thrust only as the two hulls enter the clearance corridor.
    const coast=clamp((gap-unit.radius-target.radius-5)*.032,0,.15)
    unit.throttle=clamp((gap-cruiseRange)*.087,broadside?.59:coast,.81)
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

  const assist=Math.abs(unit.jetTurn)
  const maximum=degrees*limits(unit).turn*(1+turnGain*assist)
  const ramp=(.17+.088*mass+.23*coast*coast)*(1-.32*assist)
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
  if(unit.slideX||unit.slideZ){
    const decay=Math.exp(-dt*2.5)
    unit.x+=unit.slideX*(1-decay)/2.5
    unit.z+=unit.slideZ*(1-decay)/2.5
    unit.slideX*=decay
    unit.slideZ*=decay
    if(Math.abs(unit.slideX)+Math.abs(unit.slideZ)<.001)unit.slideX=unit.slideZ=0
  }
  unit.heading=wrap(unit.heading+delta)
}

function advance(battle,unit,target,dt){
  if(!target)return
  const enemy=unit.id!==0
  const edge=Math.hypot(unit.x,unit.z)
  let desired=enemy?enemyCourse(unit,target,battle):autoCourse(battle,unit,target)
  const limit=battle.boundary??boundary
  if(edge>limit-3)unit.inbound=true
  if(unit.inbound){
    desired=Math.atan2(-unit.z,-unit.x)
    if(edge<limit-15){
      unit.inbound=false
      if(!enemy&&battle.course!==null)battle.course=unit.heading
    }
  }
  // A pursuit order tracks a ship. Only an opposing pilot can choose a
  // detour on its own. The captain must turn or open a way through a rock.
  if(enemy&&battle.rocks?.length){
    desired=skirtRocks(unit,desired,battle.rocks)
  }else unit.detour=null
  if(!enemy)maneuver(unit,battle.steer,dt)
  helm(unit,desired,dt)
}

export function navigate(battle,dt){
  const list=battle.units
  for(const unit of list)if(unit.hp>0){
    unit.fromX=unit.x
    unit.fromY=unit.y
    unit.fromZ=unit.z
    unit.fromHeading=unit.heading
    advance(battle,unit,list[unit.id?0:battle.target],dt)
  }
  clearLanes(list,dt,battle.rocks)
  updateApproach(battle,dt)
}
