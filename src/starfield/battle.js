import {collapse,isCapital} from '../combat/space/finale.js'
import {outfit,weapons} from './catalog.js'
import {available,posting} from './patrol.js'
import {pruneVolley,systemsOrder} from './commands.js'
import {moduleHit,moduleTime} from './damage.js'
import {massFactor} from './arsenal.js'
import {incomingOrigin,recordOrigin,reflectionPoint} from './discharge.js'
import {guard} from './crew.js'
import {deflects} from './fieldTypes.js'
import {trackedContact} from './approach.js'
import {navigate,pilot} from './flight.js'
import {blockRound,moveRocks} from './obstacles.js'
import {flySquadrons,releaseSection} from './squadrons.js'
import {lockWeapon,release} from './targeting.js'
import {bearing,clamp,cycle,distance,facing,firingMount,impact,obstruction,powerTick} from './tactics.js'

export function battleFor(save,index,tour=0){
  if(!available(save,index,tour))throw Error('Unavailable route')
  const foes=posting(index,tour).foes
  const units=[outfit(save),...foes].map((s,id)=>pilot(s,id,foes.length))
  return {index,tour,units,target:1,auto:save.auto,steer:0,course:0,broadside:false,cruise:false,standoff:null,
    enabled:units[0].spec.loadout.map(()=>true),volley:null,sweep:null,
    seed:1431+save.wins*127+index*17+tour*9109,practice:{energy:0,hits:0,turn:0,distance:0,blocks:0,faults:0},
    bursts:[],pending:[],events:[],serial:0,time:0,done:null,finishAt:Infinity,paid:false}
}

export function nextTarget(battle){
  for(let i=1;i<battle.units.length;i++){
    const id=1+(battle.target-1+i)%(battle.units.length-1)
    if(battle.units[id].hp>0){battle.target=id;return}
  }
}

function fire(battle,unit,target,gun,section=null,solution=null){
  const wing=!!section
  if(!wing&&!solution){
    if(unit.gate>battle.time||obstruction(unit,target,gun))return false
    if(lockWeapon(battle,unit,target,gun))return true
    unit.energy-=gun.energy
    unit.wait[gun.id??gun.key]=cycle(unit,gun)
    if(!unit.id)battle.practice.energy+=gun.energy
    unit.gate=battle.time+.31
  }
  const count=wing?1:gun.burst??1
  const ammo=count>1?{...gun,shield:gun.shield/count,hull:gun.hull/count}:gun
  if(count>1){
    const first=battle.time
    battle.bursts.push({first,source:unit.id,target:target.id,gun:ammo,index:1})
  }
  emit(battle,unit,target,ammo,section,solution?.endpoint)
  return true
}

// Later shots in a burst leave the real barrel, not a world-space copy of
// the first muzzle position. A disabled mount or an evasive turn can break
// the burst. The capacitor has already been spent for the whole trigger.
function continueBursts(battle){
  let keep=0
  for(const entry of battle.bursts){
    const {gun,source,target,first}=entry
    const unit=battle.units[source],foe=battle.units[target]
    if(!unit.hp||!foe.hp||moduleTime(unit,gun.id)>0)continue
    if(battle.time+1e-8>=first+entry.index*gun.gap){
      const gap=distance(unit,foe)
      if(!firingMount(gun,bearing(unit,foe))||gap>gun.range||gap<gun.min)continue
      emit(battle,unit,foe,gun)
      entry.index++
    }
    if(entry.index<gun.burst)battle.bursts[keep++]=entry
  }
  battle.bursts.length=keep
}

function emit(battle,unit,target,gun,section,miss){
  const wing=!!section
  const magnitude=wing?1:massFactor(gun.size)*(gun.grade?1.08:1)
  const power=wing?section.power:unit.id?.77+.029*battle.index:1
  const event={type:'shot',source:unit.id,target:target.id,serial:++battle.serial,
    id:gun.fx,weapon:gun.key,magnitude,station:gun.id??gun.key,wing,power,miss,time:battle.time}
  if(wing)event.fighters=section.fighters
  recordOrigin(event,gun,unit,target)
  event.flight=clamp(distance(wing?event.origin:unit,miss??target)/gun.speed,.13,2.4)
  blockRound(battle,event,target)
  battle.events.push(event)
  if(!event.miss)battle.pending.push({at:battle.time+event.flight,event,gun})
}

function intercept(battle,event,gun,defender,attacker){
  const aim=attacker.lock??battle.units[attacker.id?0:battle.target]
  const origin=incomingOrigin(event,gun,attacker,aim,battle.time)
  const side=facing(defender,origin)
  const protectedSide=defender.sectors[side]>0
  const crown=protectedSide&&attacker.hp>0&&deflects(defender,event)
  const ability=crown?'reflect':protectedSide?guard(defender,event,battle.seed):''
  if(ability==='reflect'&&attacker.hp>0){
    const flight=clamp(distance(defender,attacker)/gun.speed,.25,2.4)
    const deflection=reflectionPoint(defender,origin)
    const bounce={type:'shot',serial:++battle.serial,source:defender.id,target:attacker.id,origin:deflection,
      id:gun.fx,weapon:gun.key,ricochet:true,flight,magnitude:event.magnitude,power:event.power*.65,time:battle.time}
    blockRound(battle,bounce,attacker)
    battle.events.push(bounce)
    if(!bounce.miss)battle.pending.push({at:battle.time+bounce.flight,event:bounce,gun})
    defender.flash[side]=1
    return {shield:true,side,origin,deflection,absorbed:gun.shield*event.power,damage:0,ability}
  }
  const hit=impact(defender,origin,gun,event.power)
  hit.origin=origin
  if(ability==='surge'&&hit.shield&&!hit.ability){
    defender.cool[hit.side]=0
    defender.sectors[hit.side]+=Math.max(0,defender.spec.shield-defender.sectors[hit.side])*.36
    hit.ability=ability
  }
  hit.fault=moduleHit(defender,hit,event.serial)
  return hit
}

function resolveShots(battle){
  const {pending,units,time,events}=battle
  let keep=0
  for(const shot of pending){
    const {at,event,gun}=shot
    if(time<at){pending[keep++]=shot;continue}
    const {serial,source,target,power}=event
    const defender=units[target]
    if(defender.hp<=0)continue
    const damage=intercept(battle,event,gun,defender,units[source])
    if(!source)battle.practice.hits++
    if(!target&&damage.shield)battle.practice.blocks++
    if(!target&&damage.fault){
      battle.practice.faults++
      pruneVolley(battle,defender)
    }
    events.push({type:'hit',serial,source,target,power,time,magnitude:event.magnitude,...damage})
    if(defender.hp<=0){
      defender.deadAt=time
      defender.flashAt=time+collapse(defender.key)
      events.push({type:'destroy',target,time,source,weapon:gun.key,serial})
      if(!target||!units.some(u=>u.id&&u.hp>0)){
        battle.done=target?'won':'lost'
        battle.finisher={source,target,gun}
        battle.finishAt=Math.max(time+2.55,defender.flashAt+1.63)
        battle.bursts.length=0
        pending.length=0
        return
      }
      if(battle.target===target)nextTarget(battle)
    }
  }
  pending.length=keep
}

// Save for a heavy discharge only while it can bear on the target.
// Manual fire, disabled slots and impossible reserve settings bypass it.
function awaitingCharge(unit,target,gun){
  if(gun.size!=='L'&&gun.size!=='XL')return false
  const issue=obstruction(unit,target,gun)
  return !issue||issue==='power'
}

function attack(battle,unit,target){
  // A launched squadron keeps its original assignment even when the
  // captain selects another target for the ship's own batteries.
  if(unit.hangar){
    const assigned=battle.units[unit.wingTarget]
    const section=assigned?.hp>0&&releaseSection(unit,battle.time)
    if(section)fire(battle,unit,assigned,weapons.torpedo[1],section)
  }
  if(unit.lock){
    if(battle.time<unit.lock.at)return
    const solution=release(unit,target,battle.time)
    if(solution)fire(battle,unit,target,solution.gun,null,solution)
    return
  }
  if(unit.gate>battle.time)return
  const guns=unit.spec.loadout
  if(!unit.id){
    if(battle.volley){
      pruneVolley(battle,unit)
      const volley=battle.volley
      if(!volley||battle.time<volley.at)return
      const defender=battle.units[volley.target]
      for(let i=0;i<volley.slots.length;i++){
        if(!fire(battle,unit,defender,guns[volley.slots[i]]))continue
        volley.slots.splice(i,1)
        volley.sync=false
        pruneVolley(battle,unit)
        break
      }
      return
    }
    if(!battle.auto)return
  }
  const reserve=unit.spec.capacity*unit.reserve/100
  for(let i=0;i<guns.length;i++){
    const slot=(i+(unit.nextGun||0))%guns.length
    const gun=guns[slot]
    if(!unit.id){
      if(!battle.enabled[slot]||gun.energy>unit.spec.capacity-reserve)continue
      if(unit.energy-gun.energy<reserve){
        if(awaitingCharge(unit,target,gun)){unit.nextGun=slot;return}
        continue
      }
    }
    if(fire(battle,unit,target,gun)){unit.nextGun=(slot+1)%guns.length;break}
  }
}

// All commands operate on the same state as the range overlay. No clock,
// renderer, audio or DOM dependency is required to replay a battle.
export function command(battle,action,value){
  if(!battle||battle.done)return false
  const ship=battle.units[0],target=battle.units[battle.target]
  if((action==='scan'||action==='fire'||action==='volley')&&!trackedContact(battle))return false
  switch(action){
    case 'target':
      if(!Number.isInteger(value)||!value||!battle.units[value]?.hp)return false
      battle.target=value
      break
    case 'next':
      if(trackedContact(battle)||!target?.hp)nextTarget(battle)
      break
    case 'course':
      if(!Number.isFinite(value))return false
      battle.course=value;battle.broadside=false;battle.cruise=false
      break
    case 'holdRange':{
      const gun=ship.spec.loadout[value]
      if(!gun)return false
      const mount=firingMount(gun,bearing(ship,target),true)
      const reach=Math.max(gun.min+3,gun.range*.8)
      battle.standoff={slot:value,reach,center:mount?.center??0}
      battle.course=null;battle.broadside=false;battle.cruise=true
      break
    }
    case 'track':case 'flank':
      if(action==='flank'&&!ship.spec.slots.some(s=>s.broadside&&s.weapon))return false
      battle.course=null;battle.broadside=action==='flank';battle.cruise=true
      break
    case 'speed':
      if(!Number.isFinite(value))return false
      ship.throttle=clamp(value,0,1);battle.cruise=false
      if(battle.course===null&&!battle.broadside)battle.course=ship.heading
      break
    case 'hold':
      battle.course=ship.heading;battle.cruise=battle.broadside=false
      break
    case 'stop':
      battle.cruise=battle.broadside=false;battle.course=ship.heading
      ship.throttle=0
      break
    case 'fire':{
      const gun=ship.spec.loadout[value]
      return !!gun&&fire(battle,ship,target,gun)
    }
    default:return systemsOrder(battle,ship,target,action,value)
  }
  if(['target','next','holdRange','track','flank'].includes(action))battle.acquired=true
  if(['track','flank','speed','hold','stop','course'].includes(action))battle.standoff=null
  return true
}

// Drive the reactor and debris from the same clock as the fractured hull.
// A pause or half-speed maneuver must not advance a wall-clock timer.
function breakup(battle,unit,previous){
  const {flashAt,id:target}=unit,time=battle.time
  if(!flashAt||previous>flashAt+.48)return
  const capital=isCapital(unit.key)
  const emit=(type,at)=>{
    if(previous<at&&time>=at)battle.events.push({type,time:at,target,capital})
  }
  if(capital)emit('inhale',flashAt-.84)
  emit('reactor',flashAt)
  emit('debris',flashAt+.48)
}

export function tick(battle,dt){
  if(!Number.isFinite(dt)||dt<=0||dt>.1)throw RangeError('Use a bounded simulation step')
  const previous=battle.time
  battle.time+=dt
  for(const unit of battle.units)if(!unit.hp)breakup(battle,unit,previous)
  if(battle.done)return
  navigate(battle,dt)
  moveRocks(battle,dt)
  const pilot=battle.units[0]
  battle.practice.distance+=pilot.velocity*dt
  battle.practice.turn+=Math.abs(pilot.turn)*dt
  resolveShots(battle)
  if(battle.done)return
  for(const ship of battle.units)if(ship.hp>0)powerTick(ship,dt)
  if(battle.bursts.length)continueBursts(battle)
  flySquadrons(battle,dt)
  for(const ship of battle.units){
    if(ship.hp<=0)continue
    attack(battle,ship,battle.units[ship.id?0:battle.target])
  }
}
