import {bearing} from './tactics.js'
import {assignedTarget} from './fireControl.js'
import {ordnanceTypes} from './discharge.js'
import {patternOf} from '../packs/space/timing.js'

const recoilRate=4.8
const releaseTime=new Map()
for(const [id,{linked,variant}] of ordnanceTypes){
  const [count,delay]=patternOf(variant)
  releaseTime.set(id,{linked,span:Math.max(1/recoilRate,(count-1)*delay)})
}

// An active beam follows the actual defender. A queued shot instead
// keeps its chosen barrel on the release line until recoil settles.
export function turretTracking(unit,guns,battle){
  const pulses={},orders=new Map()
  for(const gun of unit.spec.loadout){
    orders.set(gun.id??gun.key,{until:-Infinity,mark:null,tube:null})
  }
  function update(time,dt,target){
    const first=target&&(unit.lock??target)
    const split=battle&&first&&!unit.id&&!unit.lock&&(battle.auto||battle.volley||battle.orders?.length)
    const base=first?bearing(unit,first):.35*Math.sin(time*.64)
    const list=unit.spec.loadout
    for(let i=0;i<list.length;i++){
      const gun=list[i],id=gun.id??gun.key
      const order=orders.get(id)
      pulses[id]=Math.max(0,(pulses[id]??0)-dt*recoilRate)
      let mark=null
      if(time<=order.until)mark=order.mark
      else if(split)mark=assignedTarget(battle,i,first)
      const angle=mark&&mark!==first?bearing(unit,mark):base
      guns.train(id,angle,pulses[id],time<=order.until?order.tube:null)
    }
  }
  function fire(entry,mark,out){
    const id=entry.station??entry.weapon,order=orders.get(id)
    if(!order)return null
    const relative=bearing(unit,mark)
    order.tube=entry.tube
    order.mark=mark
    const {span,linked}=releaseTime.get(entry.id)
    order.until=entry.time+span+(linked?entry.flight:0)
    pulses[id]=1
    guns.train(id,relative,1,order.tube)
    return guns.muzzle(id,relative,out,order.tube)
  }
  return {update,fire,pulses}
}
