import {canRepair,distribution,selectMode} from './power.js'
import {bearing,distance,facing,firingLine,reinforce} from './tactics.js'

export const scanBlocked=(ship,target)=>target.shields&&target.sectors[facing(target,ship)]>0
export const scanEnergy=12
export function scanIssue(ship,target){
  if(!target.hp)return 'noTarget'
  if(scanBlocked(ship,target))return 'scanBlocked'
  if(ship.scan)return 'reload'
  if(ship.energy<scanEnergy)return 'power'
  return ''
}
export const canScan=(ship,target)=>!scanIssue(ship,target)
const percent=n=>Number.isInteger(n)&&n>=0&&n<=100

// Hold automatic fire just long enough for an ordered ripple. Actual
// range, bearing and available charge are checked again at each muzzle.
function salvo(battle,ship,target){
  if(battle.volley){battle.volley=null;return true}
  const slots=[],angle=bearing(ship,target),d=distance(ship,target)
  let delay=0,energy=0
  for(const [index,gun] of ship.spec.loadout.entries()){
    if(!firingLine(gun,angle)||d<gun.min||d>gun.range)continue
    if(energy+gun.energy>ship.spec.capacity)continue
    slots.push(index)
    delay=Math.max(delay,ship.wait[gun.key])
    energy+=gun.energy
  }
  if(!slots.length)return false
  const charge=Math.max(delay,(energy-ship.energy)/ship.spec.output,battle.time<ship.gate?ship.gate-battle.time:0)
  battle.volley={target:target.id,at:battle.time+Math.min(5,charge),slots}
  return true
}

export function systemsOrder(battle,ship,target,action,value){
  switch(action){
    case 'alert':return selectMode(ship,value)
    case 'power':return distribution(ship,value?.index,value?.amount)
    case 'threshold':
      if(!percent(value))return false
      ship.repair.threshold=value
      break
    case 'reserve':
      if(!percent(value))return false
      ship.reserve=value
      break
    case 'repair':
      if(!canRepair(ship))return false
      ship.repair.manual=!ship.repair.manual
      break
    case 'scan':
      if(!canScan(ship,target))return false
      ship.energy-=scanEnergy;ship.scan=8;target.scanned=11
      battle.sweep={time:battle.time,id:target.id}
      break
    case 'shields':
      if(ship.warm>0)return false
      ship.shields=!ship.shields
      ship.warm=.75
      break
    case 'reinforce':return reinforce(ship,value)
    case 'auto':battle.auto=!battle.auto;break
    case 'bankAuto':
      if(!Number.isInteger(value)||!ship.spec.loadout[value])return false
      battle.enabled[value]=!battle.enabled[value]
      break
    case 'volley':return salvo(battle,ship,target)
    default:return false
  }
  return true
}
