import {arsenal} from './arsenal.js'
import {canMount,generators,outfit} from './catalog.js'
import {reserveFraction,standbyDraw} from './crew.js'

// Keep preview and purchase on the same budget. Standby load is continuous.
// The capacitor limit for an individual shot is a separate flight check.
export function powerCheck(save,part?,value?,slot=0,grade=0){
  const ship=outfit(save)
  let {gross,idle:required}=ship
  let valid=true
  if(part==='install'){
    const seat=ship.slots[slot]
    valid=!!seat&&canMount(ship.key,slot,value)&&(grade===0||grade===1)
    if(valid){
      const current=ship.loadout.find(gun=>gun.slot===slot)
      if(current)required-=standbyDraw(current)
      if(value)required+=standbyDraw({...arsenal[value][grade],expansion:seat.expansion})
    }
  }else if(part==='core'){
    valid=Object.hasOwn(generators,value)
    if(valid)gross=outfit({...save,core:value}).gross
  }else if(part==='flak'||part==='hangar'){
    required=outfit({...save,[part]:value}).idle
  }else if(part==='arm'){
    required=outfit({...save,fitted:{...save.fitted,[value]:1-save.fitted[value]}}).idle
  }
  const available=gross*(1-reserveFraction)
  const shortage=Math.max(0,required-available)
  // An old build may already be overloaded. Let its captain remove one
  // device at a time or upgrade the core, without discarding paid hardware.
  const before=ship.idle-ship.gross*(1-reserveFraction)
  const ok=valid&&(shortage<1e-8||shortage<before-1e-8)
  return {ok,required,available,shortage,gross}
}
