import {moduleTime} from './damage.js'
import {angleTo,bearing,firingLine,distance,cycle,clamp} from './tactics.js'

const spool={rail:2.55,torpedo:2.05}
export const lockSeconds=(unit,gun)=>unit?.id?(spool[gun.key]??0):0

// Heavy enemy batteries commit to one firing solution. They can lead a
// steady course, but cannot follow a sudden lateral turn during charge.
export function lockWeapon(battle,ship,target,gun){
  const seconds=lockSeconds(ship,gun)
  if(!seconds)return false
  const lead=Math.min(seconds*.61+distance(ship,target)/gun.speed,1.35)
  const x=target.x+Math.cos(target.heading)*lead*target.velocity
  const z=target.z+Math.sin(target.heading)*lead*target.velocity
  ship.lock={gun,at:battle.time+seconds,seconds,x,z,y:target.y+target.climb*lead}
  return true
}

export function release(ship,target,time){
  const {gun,x,y,z}=ship.lock
  ship.lock=null
  const distanceTo=distance(ship,target)
  const aligned=firingLine(gun,bearing(ship,{x,z}))
  if(moduleTime(ship,gun.id??gun.key)>0||!aligned||distanceTo<gun.min||distanceTo>gun.range||ship.energy<gun.energy){
    ship.wait[gun.id??gun.key]=cycle(ship,gun)*.38
    return null
  }
  const direction=angleTo(ship,{x,z})
  const dx=Math.cos(direction),dz=Math.sin(direction)
  const cross=Math.abs((target.z-ship.z)*dx-(target.x-ship.x)*dz)
  const forward=(target.x-ship.x)*dx+(target.z-ship.z)*dz
  const miss=forward<=0||cross>target.radius*.86||Math.abs(target.y-y)>target.rise
  const endpoint=miss?{x:ship.x+dx*(distanceTo+14),y,z:ship.z+dz*(distanceTo+14)}:null
  ship.energy-=gun.energy
  ship.wait[gun.id??gun.key]=cycle(ship,gun)
  ship.gate=time+.19
  return {gun,endpoint}
}

export function paintThreat(ctx,lens,ship,time,from,to){
  const {lock}=ship
  if(!lock||!ship.hp)return
  lens.project(ship.x,ship.y,ship.z,from)
  lens.project(lock.x,lock.y,lock.z,to)
  if(!from.visible||!to.visible)return
  const charge=clamp(1-(lock.at-time)/lock.seconds,0,1)
  ctx.strokeStyle='#ffb375'
  ctx.lineWidth=1+charge
  ctx.globalAlpha=.38+charge*.55
  ctx.setLineDash([6,7])
  ctx.beginPath()
  ctx.moveTo(from.x,from.y)
  ctx.lineTo(to.x,to.y)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(to.x,to.y,11+(1-charge)*14,-Math.PI/2,Math.PI*(2*charge-.5))
  ctx.stroke()
  ctx.globalAlpha=1
}
