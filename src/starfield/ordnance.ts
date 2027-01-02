import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {applyPlayEnvelope} from '../core/material.js'
import {createSpaceTargets,createSpaceWeapon} from '../packs/space/fleet.js'
import {weaponWeight,weaponProfile} from '../packs/space/catalog.js'
import {ordnanceTypes,shotAim} from './discharge.js'
import {bearing,facing,sectorAngle,wrap} from './tactics.js'
import {armorSpray,fieldResponse} from './impacts.js'
import {fitsOpening,plate,preparePlates} from './plate.js'
import {launchControl,specializeRound} from './launch.js'
import {throughRock,transmitted} from './rockPath.js'
import {massGauge} from './fireOptics.js'
import {batteryOptics} from './batteryOptics.js'
import {weapons as loadouts} from './catalog.js'

const origin=new T.Vector3()
const capacity=16
const {smoothstep}=T.MathUtils

// The shield display is horizontal, but the ship can roll and pitch.
// Keep a salvo's scatter inside the damaged sector in world space, then
// project clipped contacts back onto the ship's actual ellipsoid.
function fitSector(actor,sites,side,axis,inv){
  if(!Number.isInteger(side)||!Number.isFinite(actor.unit.heading))return
  const center=actor.unit.heading+side*sectorAngle
  const limit=sectorAngle*.498
  for(let i=0;i<sites.count;i++){
    const p=sites.points[i]
    axis.copy(p).applyQuaternion(actor.group.quaternion)
    const delta=wrap(Math.atan2(axis.z,axis.x)-center)
    if(Math.abs(delta)<=limit)continue
    const angle=center+Math.sign(delta)*limit
    const d=Math.hypot(axis.x,axis.z)
    axis.x=d*Math.cos(angle)
    axis.z=d*Math.sin(angle)
    p.copy(axis).applyQuaternion(inv).divide(actor.radii).normalize()
    sites.normals[i].copy(p).divide(actor.radii).normalize()
    p.multiply(actor.radii)
  }
}

function projectile(parent,id,seed){
  const group=new T.Group(),fade={value:1},solids=[]
  group.name='Battery discharge'
  parent.add(group)
  const radii=new T.Vector3(1,1,1),point=new T.Vector3(1,0,0),normal=point.clone()
  const sites=createSpaceTargets({id,seed,spread:.51,point,normal,center:origin,radii})
  const vectors=()=>sites.points.map(()=>new T.Vector3())
  const points=vectors(),normals=vectors(),intercepts=vectors()
  const targets={points,normals,destinations:points,count:sites.count,delay:sites.delay}
  let exposed
  const path={releases:vectors(),intercepts},muzzle=new T.Vector3(),socket=new T.Vector3()
  const fx=createSpaceWeapon(group,{id,seed,from:muzzle,point:points[0],normal:normals[0],targets,path,
    mode:'impact',quality:'eco',lod:2,combat:true})
  group.traverse((mesh:RenderNode)=>{
    if(!mesh.isMesh)return
    if(mesh.material.transparent)applyPlayEnvelope(mesh.material,fade)
    else solids.push(mesh)
  })
  const inv=new T.Quaternion(),offset=new T.Vector3(),axis=new T.Vector3()
  const span=sites.delay*(sites.count-1)
  const {variant,linked}=ordnanceTypes.get(id),weight=weaponWeight(variant)
  const profile=weaponProfile(variant),guided=launchControl(group,profile)
  const finish=batteryOptics(group,profile)
  const route=throughRock(group,linked)
  group.traverse(specializeRound)
  const trace=(group.getObjectByName('Muzzle and payload') as RenderNode).material.uniforms
  const shock=(group.getObjectByName('Contact star') as RenderNode).material.uniforms.shockSize
  const radius=shock.value,blast=profile==='solar'?1.92:profile==='rail'?1.52:1.25
  const emitter=new T.Vector3(),release=new T.Vector3()
  let actor,gun,wing,fighters,released,start,travel,landed,missing,freeze,previous,locked,miss
  let beam,station,tube,bounce,plateVersion,magnitude,rock,retained,aimPoint,anchor
  // Project the launcher into ellipsoid space before introducing the
  // small fire-control offset. The gradient gives the physical normal.
  function aim(hit?){
    if(miss)return
    const unit=actor.unit,body=actor.group
    const mark=anchor?axis.copy(anchor).applyQuaternion(body.quaternion).add(body.position):emitter
    const side=hit?.side??facing(unit,mark)
    const hull=hit?!hit.shield&&!hit.broken:unit.sectors&&(!unit.shields||unit.sectors[side]<=0)
    if(hull&&locked===side&&!hit?.deflection&&preparePlates(actor.armor.geometry)===plateVersion){
      if(!hit||fitsOpening(actor,sites,side))return
    }
    point.copy(hit?.deflection??mark).sub(body.position)
      .applyQuaternion(inv.copy(body.quaternion).invert())
    point.divide(radii).normalize()
    if(point.lengthSq()<.5)point.set(1,0,0)
    if(!hit?.deflection&&!anchor){
      axis.copy(offset).addScaledVector(point,-offset.dot(point))
      point.add(axis).normalize()
    }
    normal.copy(point).divide(radii).normalize()
    point.multiply(radii)
    sites.update()
    fitSector(actor,sites,side,axis,inv)
    locked=hull?side:null
    if(hull)plateVersion=plate(actor,sites,side)
  }
  function followGun(elapsed){
    if(bounce||!gun.group.visible||!beam&&released===sites.count&&(elapsed>.165||wing))return
    if(wing){
      // Each strike craft owns its release point. After release the
      // missile is independent of the pilot and of the carrier's roll.
      for(let i=released;i<sites.count;i++){
        const firing=elapsed>=i*sites.delay
        const point=path.releases[i]
        const index=fighters?fighters[i%fighters.length]:i
        if(wing.muzzle(index,point,firing))point.sub(group.position).divideScalar(group.scale.x)
        else if(firing&&fighters){
          // A lost pilot cannot light a rack. Finish an already committed
          // salvo from a surviving rack, or its last sampled release point.
          for(const slot of fighters)if(wing.muzzle(slot,point,true)){
            point.sub(group.position).divideScalar(group.scale.x)
            break
          }
        }
        if(firing)released=i+1
      }
      return
    }
    const body=gun.group,angle=bearing(gun.unit,aimPoint)
    if(!gun.guns?.muzzle(station,angle,release,tube)){
      release.copy(socket).applyQuaternion(body.quaternion).add(body.position)
    }
    if(beam)emitter.copy(release)
    release.sub(group.position).divideScalar(group.scale.x)
    if(beam)muzzle.copy(release)
    trace.mouth?.value.copy(release)
    // Sample later launches from the live rack without dragging the first
    // missile or its intended contact along with the turning ship.
    for(let i=beam?0:released;i<sites.count;i++){
      path.releases[i].copy(release)
      if(!beam&&elapsed>=i*sites.delay)released=i+1
    }
  }
  function track(age){
    const body=actor.group
    for(let i=0;i<sites.count;i++){
      if(miss){
        points[i].set(miss.x,(miss.y??0)+(rock?0:i*.12),miss.z).sub(group.position).divideScalar(group.scale.x)
        normals[i].subVectors(path.releases[i],points[i]).normalize()
      }else{
        points[i].copy(sites.points[i]).applyQuaternion(body.quaternion).add(body.position)
          .sub(group.position).divideScalar(group.scale.x)
        normals[i].copy(sites.normals[i]).applyQuaternion(body.quaternion)
      }
      if(previous<i*sites.delay)intercepts[i].copy(points[i])
    }
    previous=age
  }
  function launch(event,target,source){
    actor=target??source
    gun=source
    miss=event.miss
    aimPoint=shotAim(event,actor.unit)
    rock=!!miss&&event.rock!=null
    wing=event.wing?source.wing:null
    fighters=event.fighters
    station=event.station??event.weapon
    tube=event.tube
    bounce=!!event.ricochet
    beam=linked&&!bounce&&!event.wing
    released=1
    muzzle.setScalar(0)
    emitter.copy(event.from)
    socket.subVectors(event.from,gun.group.position).applyQuaternion(inv.copy(gun.group.quaternion).invert())
    for(const release of path.releases)release.setScalar(0)
    previous=-Infinity
    locked=null
    radii.copy(actor.radii)
    // The simulation owns the contact in ship space. Keep that site as
    // the hull rolls instead of introducing a second fire-control offset.
    anchor=event.directContact
    start=event.time
    travel=Math.max(.001,event.flight)
    landed=missing=Infinity
    group.position.copy(event.from)
    magnitude=event.magnitude??1
    group.scale.setScalar(.91*magnitude*Math.sqrt(event.power))
    retained=route(event)
    trace.strength.value=1
    trace.mouth?.value.setScalar(0)
    if(trace.bore)trace.bore.value=massGauge(magnitude)
    guided?.(event,gun,socket,actor)
    finish(event)
    group.visible=true
    offset.set(Math.sin(event.serial*1.78),Math.cos(event.serial*4.11),Math.sin(event.serial*3.47)).multiplyScalar(.185)
    fade.value=1
    aim()
    track(-travel)
  }
  function strike(event,field,spray){
    if(miss||landed!==Infinity||missing!==Infinity)return
    landed=event.time
    missing=Infinity
    followGun(landed-start)
    aim(event)
    const protectedHit=event.shield||event.broken
    const impulse=weight*magnitude*retained
    shock.value=radius*(protectedHit?.6:blast)*Math.sqrt(magnitude)*retained
    if(protectedHit)field.strike(event,sites,impulse,!!guided)
    spray.burst(event,actor,sites,group,path.releases,impulse)
    track(0)
    if(!event.broken||!(event.damage>0))return sites
    // Overflow hits the plate underneath. Leave the field anchors intact
    // so the fading breach cannot collapse onto the hull as it turns.
    exposed??={points:vectors(),normals:vectors(),count:sites.count,delay:sites.delay}
    for(let i=0;i<sites.count;i++){
      exposed.points[i].copy(sites.points[i])
      exposed.normals[i].copy(sites.normals[i])
    }
    plate(actor,exposed,event.side)
    const transfer=event.damage/(event.damage+(event.absorbed??0))
    spray.burst(event,actor,exposed,group,path.releases,impulse*(.4+.6*transfer),sites)
    return exposed
  }
  function draw(time){
    const elapsed=time-start
    if(missing===Infinity)followGun(elapsed)
    if(landed===Infinity&&missing===Infinity){
      if(rock&&time>=start+travel){
        // A scheduled rock contact owns its own detonation, never a shield.
        landed=start+travel
        shock.value=radius*Math.sqrt(magnitude)*retained
      }else if(!miss&&(!actor.group.visible||actor.unit.hp<=0)||elapsed>=travel){
        // No simulation confirmation means no flash or phantom shield.
        missing=Math.min(time,start+travel)
        freeze=Math.min(-.001,elapsed-travel)
      }else aim()
    }
    const age=landed<Infinity?time-landed:Math.min(-.001,elapsed-travel)
    if(trace.passages.value)trace.strength.value=transmitted(trace,age)
    if(missing<Infinity){
      fade.value=1-smoothstep(time-missing,0,.2)
      fx.update(elapsed,freeze,travel)
      for(const mesh of solids)mesh.visible=false
    }else{
      const cut=beam&&!miss&&actor.unit.hp<=0
      fade.value=cut?1-smoothstep(age,.14,.38):1-smoothstep(age-span,.74,1.18)
      if(miss||actor.group.visible)track(age)
      fx.update(elapsed,age,travel)
    }
    group.visible=fade.value>0
    return group.visible
  }
  return {id,group,trace,launch,strike,draw,get landed(){return Math.min(landed,missing)}}
}

export function createOrdnance(parent,actors,sparks?){
  const root=new T.Group()
  root.name='Starfield ordnance'
  parent.add(root)
  const fields=actors.map(actor=>fieldResponse(root,actor)),spray=armorSpray(root,sparks)
  const live=new Map(),pool=[]
  let disposed=false
  function prime(){
    if(disposed||pool.length)return
    const mounted=new Set<number>()
    for(const {unit,armor} of actors){
      preparePlates(armor.geometry)
      for(const gun of unit.spec.loadout)mounted.add(gun.fx)
      if(unit.spec.wings)mounted.add(loadouts.torpedo[1].fx)
    }
    for(const id of mounted){
      const round=projectile(root,id,id+(pool.length+1)*107)
      round.group.visible=false
      pool.push(round)
    }
    for(const field of fields)field.prime()
  }
  function shot(event){
    if(disposed||live.has(event.serial))return
    const {id,serial,source,target}=event
    let round=pool.find(r=>!r.active&&r.id===id)
    if(!round&&pool.length>=capacity){
      // A saturated salvo can restart a matching afterglow in place.
      const old=pool.find(r=>!r.active)??pool.reduce((a,b)=>a.landed<=b.landed?a:b)
      live.delete(old.serial)
      if(old.id===id)round=old
      else{
        pool.splice(pool.indexOf(old),1)
        disposeTree(old.group)
      }
    }
    if(!round){
      round=projectile(root,id,serial*107+id)
      pool.push(round)
    }
    Object.assign(round,{serial,source,target,active:true})
    round.launch(event,actors[target],actors[source])
    live.set(serial,round)
  }
  function hit(event){
    const round=live.get(event.serial)
    if(round&&round.target===event.target&&round.source===event.source){
      return round.strike(event,fields[event.target],spray)
    }
  }
  function collision(event,sites){
    if(!disposed&&event.shield)fields[event.target].strike(event,sites,event.magnitude,false)
  }
  function illuminate(light){
    for(const round of live.values())light(round.trace,round.group)
  }
  function update(time){
    if(disposed)return
    for(const [serial,round] of live)if(!round.draw(time)){
      round.active=false
      live.delete(serial)
    }
    for(const field of fields)field.update(time)
    spray.draw(time)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    live.clear()
    pool.length=0
    disposeTree(root)
  }
  return {prime,shot,hit,collision,illuminate,update,dispose}
}
