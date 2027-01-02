import {Quaternion,Vector3} from 'three'
import {plate} from './plate.js'
import {penetrationDelay} from './impacts.js'

interface WoundState {
  weapon?:string
  damage?:number
  power?:number
  seed?:number
  extent?:number
}


const capacity=10

// One physical register per hull. Materials and leaks share local anchors
// while detached fragments keep the velocity of the ship at contact time.
export function hullWounds(unit,seed){
  const anchors=Array.from({length:capacity},()=>new Vector3())
  const damage=anchors.map((_,index):{battery:number,index:typeof index,contact:number,intensity:number,normal:import('three').Vector3,direction:import('three').Vector3} & WoundState=>({
    battery:0,index,contact:Infinity,intensity:0,normal:new Vector3(),direction:new Vector3()
  }))
  const fallback={points:[new Vector3()],normals:[new Vector3()],count:1,delay:0}
  const inverse=new Quaternion(),source=new Vector3()
  let cursor=0,last=unit.hp,applied=0

  // A collision or an evicted projectile may have no live muzzle. Project
  // its incoming direction onto the same solid plates as a normal round.
  function locate(actor,event){
    const p=fallback.points[0].copy(source)
    if(p.lengthSq()<1e-8)p.set(1,0,0)
    p.divide(actor.radii).normalize()
    fallback.normals[0].copy(p).divide(actor.radii).normalize()
    p.multiply(actor.radii)
    plate(actor,fallback,event.side)
    return fallback
  }

  function strike(actor,event,origin,sites,sparks){
    if(!(event.damage>1e-6))return
    const ram=event.type==='collision'
    const delayed=ram?event.breach:event.broken
    const at=event.time+(delayed?penetrationDelay:0)
    const {group}=actor
    inverse.copy(group.quaternion).invert()
    source.copy(origin).sub(group.position).applyQuaternion(inverse)
    if(!sites?.count)sites=locate(actor,event)
    const loss=event.damage/sites.count
    applied+=event.damage
    for(let i=0;i<sites.count;i++){
      const record=damage[cursor]
      const point=anchors[cursor].copy(sites.points[i])
      cursor=(cursor+1)%capacity
      record.contact=at+i*(sites.delay??0)
      record.weapon=ram?'collision':event.weapon??'pulse'
      record.damage=loss
      record.power=event.power??1
      record.intensity=1
      record.seed=(seed^Math.imul(event.serial,1987)^Math.imul(i+1,3319))>>>0
      record.extent=Math.min(2.3,.57+.46*Math.sqrt(event.magnitude??1)+.57*Math.sqrt(loss/24))
      const n=record.normal.copy(sites.normals[i]).normalize()
      if(n.lengthSq()<.5)n.copy(point).normalize()
      if(n.dot(point)<0)n.negate()
      record.direction.copy(point).sub(source).normalize()
      if(record.direction.lengthSq()<.5)record.direction.copy(n).negate()
      sparks.breach(actor,event,record,point)
    }
  }

  // Repair the oldest registered breach first. A recharged shield or an
  // engineer fixing a turret cannot weld a hole in the hull. Once sealed,
  // keep its dark scar until this entry is needed for a newer impact.
  function update(){
    let restored=Math.min(unit.spec.hp-last,unit.hp-last+applied)
    last=unit.hp
    applied=0
    for(let i=0;i<capacity&&restored>1e-7;i++){
      const record=damage[(cursor+i)%capacity]
      if(!record.intensity)continue
      const open=record.damage*record.intensity
      record.intensity=Math.max(0,open-restored)/record.damage
      restored-=open
    }
    return Math.max(0,Math.min(1,unit.hp/unit.spec.hp))
  }
  return {damage,anchors,strike,update}
}
