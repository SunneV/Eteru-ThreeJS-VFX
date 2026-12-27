import {moduleTime,repairMeter} from './damage.js'
import {clamp,cycle} from './tactics.js'

// A pair of physical turrets on one bank shares a capacitor and a fault
// timer. Both the deck and the selected-bank command read the same clock.
export function bankStatus(unit,gun,time,rate=1){
  const wait=Math.max(unit.wait[gun.id],unit.gate-time)
  const repair=moduleTime(unit,gun.id)?repairMeter(unit,gun.id,rate):null
  const loaded=repair?.fraction??clamp(1-wait/cycle(unit,gun),0,1)
  return {wait,repair,loaded}
}

export function repairTarget(unit,index){
  const selected=unit.spec.loadout[index]?.id
  if(moduleTime(unit,selected))return selected
  if(unit.repair?.focus&&moduleTime(unit,unit.repair.focus))return unit.repair.focus
  return Object.keys(unit.faults).find(id=>moduleTime(unit,id)>0)
}
