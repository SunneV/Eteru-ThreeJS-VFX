import {gunOrigin} from './discharge.js'
import {massFactor} from './arsenal.js'
import {penetrationPlan} from './obstacles.js'
import {shotLine} from './rockRay.js'
import {stoneTarget} from './rockAim.js'
import {hullEntry} from './shipRay.js'
import {bearing,clamp,distance,facing,firingMount} from './tactics.js'

function tube(ship,target,gun){
  if(!target?.hp||target===ship)return null
  const gap=distance(ship,target)
  return gap>=gun.min&&gap<=gun.range?firingMount(gun,bearing(ship,target)):null
}

// Never march a ray for every turret on every frame. Use the actual
// muzzle and the penetration solver only at the instant of automatic fire.
function clear(battle,ship,target,gun,mount){
  if(!battle.rocks?.length)return true
  const origin=gunOrigin(ship,gun,bearing(ship,target),gun.mounts.indexOf(mount))
  const line=shotLine(origin,target,clamp(distance(ship,target)/gun.speed,.13,2.4))
  if(!line)return true
  const event={serial:battle.serial+1,weapon:gun.key,id:gun.fx,grade:gun.grade,model:gun.model,
    magnitude:massFactor(gun.size)*(gun.grade?1.08:1),power:ship.batteryPower??1}
  const stop=Math.min(1,hullEntry(target,origin,line.direction)/line.range)
  const last=penetrationPlan(battle,line,event,gun,stop).at(-1)
  return !last||last.work.through
}

// A secondary solution never changes the captain's selected target.
// Prefer a clean line and match the payload to the exposed sector. If
// every path is blocked, keep excavating the primary's firing lane.
export function bearingTarget(battle,ship,gun,primary,atTrigger=false){
  if(!primary||ship.id)return null
  const main=tube(ship,primary,gun)
  if(main&&(!atTrigger||battle.units.length<3||clear(battle,ship,primary,gun,main)))return primary
  let best=null,score=-Infinity
  for(let i=1;i<battle.units.length;i++){
    const other=battle.units[i]
    if(other===primary)continue
    const mount=tube(ship,other,gun)
    if(!mount)continue
    const screen=other.shields&&other.sectors[facing(other,ship)]>0
    const match=(screen?gun.shield:gun.hull)/Math.max(1,gun.hull+gun.shield)
    const finishing=!screen&&other.hp<=gun.hull?1:0
    const value=finishing+match+.14*(1-other.hp/other.spec.hp)-.2*distance(ship,other)/gun.range
    if(value<=score)continue
    if(atTrigger&&!clear(battle,ship,other,gun,mount))continue
    best=other
    score=value
  }
  return best??(main?primary:null)
}

// Show and train the same bank that the captain has queued. This preview
// resolves bearings only. Cover and energy are rechecked at release.
export function assignedTarget(battle,index,primary){
  const ship=battle.units[0],gun=ship.spec.loadout[index]
  if(!gun||ship.faults[gun.id])return null
  if(battle.orders?.length){
    const order=battle.orders.find(o=>o.key==='bank'+index)
    if(order?.action==='excavate')return stoneTarget(battle,order.value,gun)
    if(order)return battle.units[order.target]?.hp?battle.units[order.target]:null
  }
  const volley=battle.volley
  if(volley?.slots.includes(index))return bearingTarget(battle,ship,gun,battle.units[volley.target])
  if(!battle.auto||!battle.enabled[index])return null
  return bearingTarget(battle,ship,gun,primary)
}
