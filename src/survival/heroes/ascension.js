import {createAngelMotion} from '../../combat/angelMotion.js'
import {buildWeaponMesh} from '../../actors/weapons.js'
import {falcon,flightClock} from '../ultimateFx/flight.js'

// While airborne, all heroes wield the same blade. Swap only the visual
// attached to the live hand, so armour, face, cape and level stay intact.
export function createAscension(rig,torso,motion,weapon){
  const hilt=rig.sockets.weapon_hilt
  const original=hilt.getObjectByName('weapon_'+weapon)
  const blade=buildWeaponMesh('sword',falcon.colors).group
  blade.name='Angelic blade'
  blade.visible=false
  hilt.add(blade)
  const unit={
    rig,torso,
    point(key,out){return rig.sockets[key].getWorldPosition(out)},
    pose(clip,t,from,yaw){
      motion.clip=clip
      motion.from=from
      motion.yaw=yaw
      rig.update(t,1)
      rig.group.updateMatrixWorld(true)
    }
  }
  const fly=createAngelMotion(unit)
  const home=motion.from
  function land(){
    if(!blade.visible)return
    blade.visible=false
    original.visible=true
    motion.from=home
  }
  function update(c){
    original.visible=false
    blade.visible=true
    return fly(c.flight,flightClock(c.age))
  }
  return {unit,update,land}
}
