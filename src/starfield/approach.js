import {limits} from './power.js'
import {distance} from './tactics.js'

const seconds=8
export const approachThrottle=.67
export const approaching=battle=>battle?.approach>0

// The navigation computer keeps a provisional course towards the formation.
// The captain can lock a contact on approach, otherwise sensors do it at range.
export function trackedContact(battle){
  if(approaching(battle)&&!battle.acquired)return null
  const unit=battle.units[battle.target]
  return unit?.id&&unit.hp>0?unit:null
}

// Account for the longest battery on either side, including carrier sorties.
function reach(unit){
  let range=unit.spec.wings?55:0
  for(const gun of unit.spec.loadout)range=Math.max(range,gun.range)
  return range
}

// Position the whole formation once, before the jump is drawn. Nothing
// takes over the helm or snaps a ship to a waypoint after arrival.
export function beginApproach(battle){
  if(battle.time||battle.approach!=null)return battle
  const [pilot,...foes]=battle.units
  const range=reach(pilot)
  let shift=0
  pilot.velocity=limits(pilot).speed*pilot.throttle
  for(const foe of foes){
    foe.velocity=limits(foe).speed*approachThrottle
    foe.contactRange=Math.max(range,reach(foe))
    const gap=Math.max(55,foe.contactRange+seconds*(pilot.velocity+foe.velocity))
    const dz=foe.z-pilot.z
    const dx=Math.sqrt(Math.max(0,gap*gap-dz*dz))
    shift=Math.max(shift,dx-(foe.x-pilot.x))
  }
  pilot.x-=shift*.5
  for(const foe of foes)foe.x+=shift*.5
  battle.approach=seconds
  return battle
}

export function updateApproach(battle,dt){
  if(!approaching(battle))return
  const hero=battle.units[0]
  let left=battle.approach-dt
  for(const foe of battle.units){
    if(!foe.id||!foe.hp)continue
    const gap=distance(hero,foe)-foe.contactRange
    const speed=hero.velocity+foe.velocity
    if(speed>0)left=Math.min(left,gap/speed)
  }
  battle.approach=left<1e-8?0:left
}
