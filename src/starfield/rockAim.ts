import {bearing,clamp,degrees,distance,firingMount,obstruction,wrap} from './tactics.js'
import {gunOrigin} from './discharge.js'
import {hullEntry} from './shipRay.js'
import {shotLine,traceStone,pointOnLine} from './rockRay.js'
import {fromStone,stoneFrame,toStone} from './rockSdf.js'
import {penetrationPlan} from './obstacles.js'

// The selector follows a location in the rock, not an immobile billboard.
// A short step inside the first solid lobe prevents a tangent click from
// skating across the surface when viewed from the physical muzzle.
export function pickStone(battle,eye,far){
  const line=shotLine(eye,far)
  if(!line)return null
  let nearest=1,selected=null
  for(const rock of battle.rocks??[]){
    const trace=traceStone(rock,line,battle.time,nearest)
    if(!trace)continue
    nearest=trace.near
    const pad=Math.min(rock.radius*.32,(trace.spans[1]-trace.spans[0])*.48)
    const p=pointOnLine(line,nearest+pad/line.range)
    const offset=toStone(stoneFrame(rock,battle.time),p.x-rock.x,p.y-(rock.y??0),p.z-rock.z)
    selected={rock:rock.id,offset}
  }
  return selected
}

export function stoneTarget(battle,selection,gun){
  if(!gun||!Number.isInteger(selection?.rock))return null
  const rock=battle.rocks?.[selection.rock]
  if(!rock||rock.hp<=0)return null
  const {x=0,y=0,z=0}=selection.offset??{}
  if(!(Math.hypot(x,y,z)<=rock.radius*1.001))return null
  const pilot=battle.units[0]
  const lead=clamp(distance(pilot,rock)/gun.speed,.13,2.4)
  const p=fromStone(stoneFrame(rock,battle.time+lead),x,y,z)
  return {x:rock.x+p.x+(rock.vx??0)*lead,y:(rock.y??0)+p.y,z:rock.z+p.z+(rock.vz??0)*lead,
    selection,hp:rock.hp,id:battle.target}
}

// A manual rock shot follows the line picked by the captain. A ship
// already on that line can catch the remaining energy behind the rock.
export function aimThrough(battle,gun,from,mark){
  const ray=shotLine(from,mark)
  if(!ray)return null
  // Range is measured on the navigation plane from the same reference
  // as the battery ring. A forward barrel gives no range bonus.
  const pilot=battle.units[0],d=ray.direction
  const x=from.x-pilot.x,z=from.z-pilot.z
  const a=d.x*d.x+d.z*d.z,b=x*d.x+z*d.z
  const disc=b*b+a*(gun.range**2-x*x-z*z)
  const reach=a>1e-8?(Math.sqrt(Math.max(0,disc))-b)/a:gun.range
  const end=pointOnLine(ray,Math.max(1,reach/ray.range))
  const line=shotLine(from,end,clamp(distance(pilot,end)/gun.speed,.13,2.4))
  const {range}=line
  let stop=range,target=null
  for(const unit of battle.units){
    if(!unit.id||unit.hp<=0)continue
    const gap=distance(pilot,unit)
    if(gap>gun.range||gap<gun.min)continue
    const near=hullEntry(unit,from,d)
    if(near>=stop)continue
    stop=Math.max(.001,near)
    target=unit
  }
  if(!target)return {line,end,target:null}
  const hit=pointOnLine(line,stop/range)
  const flight=Math.max(.03,line.flight*stop/range)
  return {line:shotLine(from,hit,flight),end:hit,target}
}

export function stoneReadout(battle,slot,selection){
  const unit=battle.units[0],gun=unit.spec.loadout[slot]
  const mark=stoneTarget(battle,selection,gun)
  if(!mark)return null
  const issue=obstruction(unit,mark,gun)||(unit.gate>battle.time?'reload':'')
  const angle=bearing(unit,mark)
  const mount=firingMount(gun,angle,true)
  const tube=gun.mounts.indexOf(mount)
  const origin=gunOrigin(unit,gun,angle,tube)
  const path=aimThrough(battle,gun,origin,mark)
  const steps=penetrationPlan(battle,path?.line,{weapon:gun.key,power:1},gun)
  const thickness=steps.reduce((sum,step)=>sum+step.hit.thickness,0)
  const retained=steps.at(-1)?.work.retained??1
  const wait=Math.max(unit.gate-battle.time,unit.wait[gun.id??gun.key]??0)
  const offset=wrap(angle-mount.center)
  const turn=Math.sign(offset)*Math.ceil(Math.max(0,Math.abs(offset)-mount.half)/degrees)
  return {mark,issue,thickness,retained,firstRock:steps[0]?.rock.id,range:distance(unit,mark),
    turn,wait,minimum:gun.min,maximum:gun.range,energy:Math.ceil(gun.energy-unit.energy)}
}
