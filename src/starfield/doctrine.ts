import {mulberry32} from '../core/rng.js'
import {approachThrottle} from './approach.js'
import {angleTo,clamp,distance} from './tactics.js'

// Durations are in simulation seconds. A pass has an exposed firing
// run, a bank with the stronger flank facing in, then a return to aim.
const raider={stand:19,run:7.3,bank:6.7,angle:2.22,thrust:.88,aim:.22}
const escort={stand:22,run:5.7,bank:5.4,angle:1.75,thrust:.81,aim:.29}
const line={stand:25,run:6.9,bank:5.8,angle:1.35,thrust:.68,aim:.28}
const carrier={stand:34,run:6.7,bank:6.4,angle:1.5,thrust:.65,aim:.21}
const artillery={stand:32,bank:3.5,angle:1.03,thrust:.71,aim:.1}

function deploy(unit,battle){
  const {spec,id}=unit
  let profile:typeof artillery & {run?:number}=line
  if(spec.arms.includes('rail'))profile=artillery
  else if(spec.wings)profile=carrier
  else if(spec.role==='fighter'||spec.role==='interceptor')profile=id===1?raider:escort
  const random=mulberry32(battle.seed+id*563)
  const hand=-Math.sign(unit.z)||(random()<.5?1:-1)
  const reach=Math.max(...spec.loadout.map(gun=>gun.range))
  const shortest=Math.min(...spec.loadout.map(gun=>gun.range))
  const stand=Math.min(profile.stand*1.5,shortest*.84)
  const beat=.93+.14*random()
  return {profile,hand,reach,stand,beat,next:null,end:0,reload:unit.wait.rail,peel:false}
}

// Heading increases from +X towards +Z. Turning to starboard presents
// the port sector (5). Keep the same choice throughout the entire bank.
function shieldSide(unit,fallback){
  const gap=unit.sectors[5]-unit.sectors[1]
  return unit.shields&&Math.abs(gap)>unit.spec.shield*.21?Math.sign(gap):fallback
}

// A rail ship turns only while its gun is cycling. Other ships stagger
// their runs, covering the previous ship until it turns back to fire.
function readyToBank(unit,battle,state,range){
  const {profile,beat}=state
  if(profile===artillery){
    const fired=unit.wait.rail>state.reload
    state.reload=unit.wait.rail
    return fired&&state.reload>profile.bank
  }
  if(state.next===null){
    if(range>state.reach)return false
    state.next=battle.time+beat*(profile.run-(unit.id-1)*1.6)
  }
  if(battle.time<state.next||range>state.stand+5)return false
  if(unit.id===1)return true
  const lead=battle.units[unit.id-1]
  return !lead.hp||lead.doctrine.end<=battle.time
}

export function enemyCourse(unit,target,battle){
  const state=unit.doctrine??=deploy(unit,battle)
  const {profile,beat}=state
  if(unit.lock){
    unit.throttle=.29
    return angleTo(unit,unit.lock)
  }
  const now=battle.time,range=distance(unit,target)
  const axis=angleTo(unit,target)
  // Keep the escape leg until the hulls are clear. A scheduled turn
  // must never reverse the helm halfway through a close pass.
  const safety=unit.radius+target.radius+3.1+unit.spec.speed*1.12
  state.peel=range<safety+(state.peel?4.5:0)
  if(state.peel){
    unit.throttle=Math.cos(axis-unit.heading)>.45?.41:.92
    return axis+state.hand*2.24
  }
  // Match a fleeing target's radial speed before asking for another
  // attack run. Faster captains can still outrun a heavy hull.
  const retreat=target.velocity*Math.cos(axis-target.heading)/unit.spec.speed
  const gap=range-state.stand
  if(retreat>.42){
    unit.throttle=clamp(retreat+.064*gap,.28,1)
    return axis+state.hand*profile.aim*.48
  }
  // Patrol escorts separate on the approach and turn back in to fire.
  // Limit each break to one leg. A captain can turn into an escort or
  // outrun the wing before it reaches the flank.
  if(unit.spec.pincer&&!state.deployed&&range<41){
    state.deployed=true
    const facing=Math.cos(target.heading-axis)
    if(facing<-.6&&range>21){
      state.crossUntil=now+Math.min(9.2,17/unit.spec.speed)
      state.hand=unit.spec.pincer
    }
  }
  if(now<state.crossUntil&&range>19){
    unit.throttle=.94
    return axis+state.hand*1.14
  }
  if(readyToBank(unit,battle,state,range)){
    state.hand=shieldSide(unit,state.end?-state.hand:state.hand)
    state.end=now+profile.bank*beat
    if(profile!==artillery)state.next=state.end+profile.run*beat
  }
  if(now<state.end&&range<state.reach+3){
    unit.throttle=profile.thrust
    return axis+state.hand*profile.angle
  }
  unit.throttle=gap>7?approachThrottle:clamp(.36+.044*gap,.25,approachThrottle)
  const offset=profile.aim*(.87+.28*Math.sin(now*.5*beat))
  return axis+state.hand*offset
}
