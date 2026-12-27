import {focusRepair,moduleTime} from './damage.js'
import {canRepair,distribution,limits,selectMode,routePower} from './power.js'
import {facing,reinforce} from './tactics.js'
import {bearingTarget} from './fireControl.js'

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

// A volley owns each selected feed once. A second order cancels it,
// including any rounds still waiting for the generator.
function salvo(battle,ship,target){
  if(battle.volley){battle.volley=null;return true}
  battle.volley={target:target.id,at:battle.time,slots:ship.spec.loadout.map((_,i)=>i),sync:true}
  pruneVolley(battle,ship)
  return !!battle.volley
}

export function pruneVolley(battle,ship){
  const volley=battle.volley
  if(!volley||ship.id)return
  // Finishing the lead contact should not strand a ready broadside.
  // Only a coordinated volley can hand over, never a direct fire order.
  if(!battle.units[volley.target]?.hp)volley.target=battle.target
  const target=battle.units[volley.target]
  if(!target?.hp){battle.volley=null;return}
  const {slots}=volley
  const output=ship.spec.output*limits(ship).output
  let count=0,first=Infinity,last=0
  for(const index of slots){
    const gun=ship.spec.loadout[index],id=gun.id??gun.key
    if(moduleTime(ship,id)>0||gun.energy>ship.spec.capacity)continue
    if(!bearingTarget(battle,ship,gun,target))continue
    slots[count++]=index
    const wait=ship.wait[id]
    const charge=Math.max(0,gun.energy-ship.energy)/output
    first=Math.min(first,Math.max(wait,charge))
    last=Math.max(last,wait)
  }
  slots.length=count
  if(!count){battle.volley=null;return}
  // Coordinate short reloads only. Long reloads and a small capacitor
  // should let the next affordable gun fire, not discard the order.
  if(last>5)volley.sync=false
  volley.at=Math.max(ship.gate,battle.time+Math.max(first,volley.sync?last:0))
}

function reroute(battle,ship,accepted){
  if(accepted)pruneVolley(battle,ship)
  return accepted
}

export function systemsOrder(battle,ship,target,action,value){
  switch(action){
    case 'alert':return reroute(battle,ship,selectMode(ship,value))
    case 'focusRepair':return focusRepair(ship,value)
    case 'route':return reroute(battle,ship,routePower(ship,value))
    case 'power':return reroute(battle,ship,distribution(ship,value?.index,value?.amount))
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
