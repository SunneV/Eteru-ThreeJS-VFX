import {moduleTime} from './damage.js'
import {blockRound} from './obstacles.js'

export const flakLevels=[
  {range:0,delay:0,energy:0},
  {range:14,delay:1.2,energy:2},
  {range:17,delay:.94,energy:3},
  {range:20,delay:.68,energy:4}
]
export const barrelLength=1.92

// Attach the small interceptors to physical hardpoint shoulders. The
// defense circuit remains usable when a captain leaves a main rack empty.
export function flakPorts(spec){
  if(!spec.flak)return null
  const ports=[]
  for(const slot of spec.slots)for(const {pivot,size} of slot.mounts){
    const radius=Math.min(.14,.08+size*.1)
    ports.push({x:pivot.x-radius*1.6,y:pivot.y+radius,z:pivot.z,radius})
  }
  return ports
}

function acquire(battle,ship,range){
  const c=Math.cos(ship.heading),s=Math.sin(ship.heading)
  let plane,carrier,port,best=Infinity
  for(const enemy of battle.units){
    if(!!enemy.id===!!ship.id||enemy.hp<=0||!enemy.hangar)continue
    for(const craft of enemy.hangar.planes){
      if(!craft.airborne)continue
      const dx=craft.point.x-ship.x,dz=craft.point.z-ship.z
      const x=dx*c+dz*s,y=craft.point.y-ship.y,z=dz*c-dx*s
      for(const muzzle of ship.ports){
        const d=(x-muzzle.x)**2+(y-muzzle.y)**2+(z-muzzle.z)**2
        if(d>range*range)continue
        // Finish a damaged intruder before switching to another pilot.
        const score=d+(craft.hp-1)*range*range
        if(score>=best)continue
        best=score
        plane=craft
        carrier=enemy
        port=muzzle
      }
    }
  }
  if(!plane)return
  const origin={x:ship.x+c*port.x-s*port.z,y:ship.y+port.y,z:ship.z+s*port.x+c*port.z}
  const dx=plane.point.x-origin.x,dy=plane.point.y-origin.y,dz=plane.point.z-origin.z
  const tip=Math.min(1,barrelLength*port.radius/(Math.hypot(dx,dy,dz)||1))
  origin.x+=dx*tip;origin.y+=dy*tip;origin.z+=dz*tip
  return {plane,carrier,origin,port}
}

export function interceptFighter(battle,ship,dt){
  ship.flakWait=Math.max(0,ship.flakWait-dt)
  const {delay,range,energy}=flakLevels[ship.spec.flak]
  if(ship.flakWait>1e-8||moduleTime(ship,'reactor')||ship.energy-energy<ship.spec.capacity*ship.reserve/100)return
  const lock=acquire(battle,ship,range)
  if(!lock)return
  const {plane,carrier,origin,port}=lock
  ship.energy-=energy
  ship.flakWait=delay
  // Keep the ship-gun sequence stable for its deterministic damage rolls.
  battle.flakSerial=(battle.flakSerial??0)-1
  const hit={type:'flak',source:ship.id,target:carrier.id,slot:plane.slot,port:ship.ports.indexOf(port),
    serial:battle.flakSerial,origin,point:{...plane.point},drift:{...plane.drift},time:battle.time,weapon:'flak',
    power:.35,flight:0,kill:false}
  if(!blockRound(battle,hit,plane.point)){
    plane.hp--
    if(!plane.hp){
      hit.kill=true
      plane.airborne=false
      carrier.hangar.queue.push(plane.slot)
    }
  }
  battle.events.push(hit)
}
