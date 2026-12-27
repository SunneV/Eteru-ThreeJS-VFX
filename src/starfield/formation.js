import {trackedContact} from './approach.js'
import * as T from 'three'
import {classes} from '../combat/space/classes.js'
import {buildShip} from '../combat/space/ships.js'
import {spacePlan} from '../combat/space/plan.js'
import {panorama} from '../combat/space/panorama.js'
import {turbineRings} from '../combat/space/rotors.js'
import {fleetExhaust} from '../combat/space/engines.js'
import {loss} from '../combat/space/loss.js'
import {disposeTree} from '../core/dispose.js'
import {bearing} from './tactics.js'
import {laserCut} from './laserCut.js'
import {pilotRig} from './thrusters.js'
import {shipMotion,sternTorch} from './shipMotion.js'
import {createBatteries} from './batteries.js'
import {createOrdnance} from './ordnance.js'
import {penetrationDelay} from './impacts.js'
import {createSparks} from './sparks.js'
import {finishHull} from './armor.js'
import {airGroup} from './sortie.js'
import {flakBattery} from './flak.js'

const origin=new T.Vector3(),aim=new T.Vector3()

// The stationary model owns the main turrets and the auxiliary mounts.
export function portModelKey(spec){
  const mounts=spec.loadout.map(({slot,model,grade})=>slot+'/'+model+'/'+grade)
  return [spec.key,Number(!!spec.flak),...mounts].join('|')
}

// Keep the combat materials, including their six recent local scorch
// marks, while feeding them live helm orders instead of a scripted duel.
function buildActor(root,unit,seed,world,compact){
  const key=unit.key
  const model=buildShip(root,key,compact,unit.id?null:pilotRig(key))
  const {group}=model
  const plan=spacePlan({entry:'none',tactic:'duel',attacker:key,defender:'caldera',seed,returnFire:false})
  const stations=Array.from({length:6},()=>new T.Vector3())
  const damage=stations.map((_,index)=>({contact:Infinity,battery:0,index}))
  const motion=shipMotion(model,unit)
  const livePose={at:motion.at,release:-Infinity}
  const local={...plan.left[0],outgoing:[],damage,destroyed:Infinity,livePose}
  const wear=model.coat(world,plan,local,[{anchors:stations}])
  finishHull(model,unit)
  const guns=createBatteries(group,key,unit.spec.loadout)
  const flak=flakBattery(group,unit.ports)
  const radii=new T.Vector3(...classes[key].radii)
  const pulses={}
  let latest=0
  const impact={point:new T.Vector3(),normal:new T.Vector3()}
  function stain(time,source,plate){
    const point=stations[latest]
    if(plate)point.copy(plate)
    else{
      aim.copy(source).sub(group.position).normalize()
      point.copy(group.position).addScaledVector(aim,radii.x*.56)
      group.worldToLocal(point)
    }
    damage[latest].contact=time
    latest=(latest+1)%stations.length
  }
  function pose(t,target,dt,aiming=true){
    motion.pose(t,target,dt)
    for(const gun of unit.spec.loadout){
      const id=gun.id??gun.key
      pulses[id]=Math.max(0,(pulses[id]??0)-dt*4.8)
    }
    guns.update(aiming&&target?bearing(unit,unit.lock??target):.35*Math.sin(t*.64),pulses)
  }
  return {...model,unit,radii,pulses,fieldId:unit.spec.fieldId,pose,stain,guns,flak,wear,plan,livePose,impact,impulse:motion.impulse}
}

// Build the slabs in local space while the navigator studies the map.
// Capture the actual final pose and drift only on a confirmed kill.
function prepareWreck(parent,actor,cut=false){
  const {unit,group}=actor
  const holder=new T.Group()
  holder.visible=false
  parent.add(holder)
  const capture=()=>{}
  capture.drift=new T.Vector3()
  const wreck=cut?laserCut(holder,actor,capture.drift):loss(holder,actor.plan,{...unit,destroyed:0},capture,actor,null)
  return ()=>{
    holder.position.copy(group.position)
    holder.quaternion.copy(group.quaternion)
    holder.visible=true
    capture.drift.set(Math.cos(unit.heading)*unit.velocity,unit.climb??0,Math.sin(unit.heading)*unit.velocity)
      .multiplyScalar(.35).applyQuaternion(group.quaternion.clone().invert())
    actor.wreck=wreck
    group.visible=false
    actor.thrust.mesh.visible=false
  }
}

function launch(fx,actor,defender,entry){
  if(entry.wing){
    const from=actor.wing?.muzzle(entry.fighters?.[0]??0,origin,true)??(entry.origin&&origin.copy(entry.origin))
    if(from)fx.shot({...entry,from})
    return
  }
  if(entry.ricochet){
    if(entry.origin)origin.copy(entry.origin)
    else{
      aim.copy(defender.group.position).sub(actor.group.position).normalize()
      origin.copy(actor.group.position).addScaledVector(aim,actor.unit.radius*1.14)
    }
    fx.shot({...entry,from:origin})
    return
  }
  const station=entry.station??entry.weapon
  const relative=bearing(actor.unit,entry.miss??defender.unit)
  actor.pulses[station]=1
  actor.livePose.release=entry.time
  actor.guns.update(relative,actor.pulses)
  const from=actor.guns.muzzle(station,relative,origin,entry.tube)
  if(from){
    actor.impulse?.(entry,entry.miss??defender.unit,from)
    fx.shot({...entry,from})
  }
}

export function formation(scene,units,index,battle,quality){
  const root=new T.Group(),seed=battle?.seed??529+index*61
  scene.add(root)
  const world=panorama(seed)
  // Keep the pilot and port ships fully detailed. Decide the distant
  // silhouette once, before launch, without swapping a damaged hull.
  const compact=quality?.level==='low'
  const actors=units.map(unit=>buildActor(root,unit,seed+unit.id,world,compact&&unit.id!==0))
  const plan=actors[0].plan
  const lean=!!battle&&(compact||quality?.level==='eco')
  const rings=turbineRings(root,actors,lean?{...plan,config:{...plan.config,compact:true}}:plan)
  const trails=[...actors]
  if(battle)for(const actor of actors)if(actor.unit.spec.wings){
    actor.wing=airGroup(root,actor,world,compact)
    trails.push(...actor.wing.fighters)
  }
  const plumes=fleetExhaust(root,trails,false,sternTorch)
  const sparks=battle?createSparks(root,seed,quality):null
  const fx=battle?createOrdnance(root,actors,sparks):null
  let disposed=false
  function update(time,dt,events,intro=0){
    if(disposed)return
    const clock=battle&&intro>0?-intro:time
    for(const actor of actors){
      const unit=actor.unit
      if(!actor.wreck){
        const target=battle?units[unit.id?0:battle.target]:null
        actor.pose(clock,target,dt,unit.id!==0||!!battle&&!!trackedContact(battle))
        actor.wing?.update(clock,units[unit.wingTarget]??target)
      }
    }
    for(const event of events){
      const source=actors[event.source],target=actors[event.target]
      if(event.type==='shot')launch(fx,source,target,event)
      if(event.type==='flak')sparks.flak(source,event)
      if(event.type==='hit'){
        const sites=fx.hit(event),origin=event.origin??source.group.position
        const {group,impact}=target
        if(sites){
          impact.serial=event.serial
          impact.point.copy(sites.points[0]).applyQuaternion(group.quaternion).add(group.position)
          impact.normal.copy(sites.normals[0]).applyQuaternion(group.quaternion)
        }
        target.impulse(event,origin,sites?impact.point:null)
        if(event.fault)sparks.fault(target,event,sites)
        if(event.damage>0)target.stain(event.time+(event.broken?penetrationDelay:0),origin,sites?.points[0])
      }
      if(event.type==='reactor')sparks.reactor(target,event)
      if(event.type==='destroy'){
        const cut=event.weapon==='beam'
        const detach=(cut?target.bisect:target.detach)??prepareWreck(root,target,cut)
        detach()
        target.wing?.hide()
      }
    }
    for(const actor of actors){
      if(actor.wreck)actor.wreck(time-actor.unit.deadAt)
      else actor.wear(clock)
    }
    plumes(clock,1)
    rings?.(clock)
    fx?.update(time)
    sparks?.draw(time)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    fx?.dispose()
    disposeTree(root)
  }
  function prime(){
    if(disposed||!fx)return
    fx.prime()
    const hostileLaser=units.some(u=>u.id&&u.spec.arms.includes('beam'))
    const playerLaser=units[0].spec.arms.includes('beam')||(hostileLaser&&units[0].spec.training?.reflect>0)
    for(const actor of actors){
      actor.detach??=prepareWreck(root,actor)
      if(actor.unit.id?playerLaser:hostileLaser)actor.bisect??=prepareWreck(root,actor,true)
    }
  }
  return {actors,update,dispose,prime,root,illuminate:fx?.illuminate}
}
