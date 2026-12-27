import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {applyPlayEnvelope} from '../core/material.js'
import {createSpaceTargets,createSpaceWeapon} from '../packs/space/fleet.js'
import {spaceWeapons,weaponWeight,weaponType,weaponProfile} from '../packs/space/catalog.js'
import {facing} from './tactics.js'
import {armorSpray,fieldResponse} from './impacts.js'
import {launchControl} from './launch.js'
import {weapons as loadouts} from './catalog.js'

const origin=new T.Vector3()
const weapons=new Map(spaceWeapons.map(weapon=>[weapon.id,weapon]))
const capacity=16
const {smoothstep}=T.MathUtils

// Resolve a solid plate once when a sector is exposed. The intersection
// uses a local proxy so it does not depend on a renderer having run first.
function plate(actor,sites){
  const proxy=new T.Mesh(actor.armor.geometry,actor.armor.material),ray=new T.Raycaster()
  for(let i=0;i<sites.count;i++){
    const p=sites.points[i],n=sites.normals[i]
    ray.ray.origin.copy(p)
    ray.ray.direction.copy(p).normalize().negate()
    const hit=ray.intersectObject(proxy,false)[0]
    if(hit){
      p.copy(hit.point)
      n.copy(hit.face.normal)
      if(n.dot(ray.ray.direction)>0)n.negate()
    }else p.multiplyScalar(.31)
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
  const path={releases:vectors(),intercepts},muzzle=new T.Vector3(),socket=new T.Vector3()
  const fx=createSpaceWeapon(group,{id,seed,from:muzzle,point:points[0],normal:normals[0],targets,path,
    mode:'impact',quality:'eco',lod:2,combat:true})
  group.traverse(mesh=>{
    if(!mesh.isMesh)return
    if(mesh.material.transparent)applyPlayEnvelope(mesh.material,fade)
    else solids.push(mesh)
  })
  const inv=new T.Quaternion(),offset=new T.Vector3(),axis=new T.Vector3()
  const span=sites.delay*(sites.count-1)
  const {variant}=weapons.get(id),weight=weaponWeight(variant)
  const beam=['beam','lightning'].includes(weaponType(variant))
  const profile=weaponProfile(variant),guided=launchControl(group,profile)
  const shock=group.getObjectByName('Contact star').material.uniforms.shockSize
  const radius=shock.value,blast=profile==='solar'?1.92:profile==='rail'?1.52:1.25
  let actor,gun,wing,released,start,travel,landed,missing,freeze,previous,locked,miss
  function exposed(){
    const unit=actor.unit
    return unit.sectors&&(!unit.shields||unit.sectors[facing(unit,gun.unit)]<=0)
  }
  // Project the launcher into ellipsoid space before introducing the
  // small fire-control offset. The gradient gives the physical normal.
  function aim(hull){
    if(miss||locked&&hull)return
    const body=actor.group
    point.copy(muzzle).multiplyScalar(group.scale.x).add(group.position).sub(body.position)
      .applyQuaternion(inv.copy(body.quaternion).invert())
    point.divide(radii).normalize()
    if(point.lengthSq()<.5)point.set(1,0,0)
    axis.copy(offset).addScaledVector(point,-offset.dot(point))
    point.add(axis).normalize()
    normal.copy(point).divide(radii).normalize()
    point.multiply(radii)
    sites.update()
    locked=hull
    if(hull)plate(actor,sites)
  }
  function followGun(elapsed){
    if(!gun.group.visible||(!beam&&elapsed>span+.24))return
    if(wing){
      // Each strike craft owns its release point. After release the
      // missile is independent of the pilot and of the carrier's roll.
      for(let i=released;i<sites.count;i++){
        const firing=elapsed>=i*sites.delay
        const point=path.releases[i]
        if(wing.muzzle(i,point,firing))point.sub(group.position).divideScalar(group.scale.x)
        if(firing)released=i+1
      }
      return
    }
    const body=gun.group
    muzzle.copy(socket).applyQuaternion(body.quaternion).add(body.position)
      .sub(group.position).divideScalar(group.scale.x)
    // Each missile leaves from its own gun pose. Lasers remain attached.
    for(let i=0;i<sites.count;i++){
      if(beam||previous+travel<i*sites.delay)path.releases[i].copy(muzzle)
    }
  }
  function track(age){
    const body=actor.group
    for(let i=0;i<sites.count;i++){
      points[i].copy(sites.points[i]).applyQuaternion(body.quaternion).add(body.position)
        .sub(group.position).divideScalar(group.scale.x)
      normals[i].copy(sites.normals[i]).applyQuaternion(body.quaternion)
      if(miss)points[i].set(miss.x,(miss.y??0)+i*.12,miss.z).sub(group.position).divideScalar(group.scale.x)
      if(previous<i*sites.delay)intercepts[i].copy(points[i])
    }
    previous=age
  }
  function launch(event,target,source){
    actor=target
    gun=source
    miss=event.miss
    wing=event.wing?source.wing:null
    released=1
    muzzle.setScalar(0)
    socket.subVectors(event.from,gun.group.position).applyQuaternion(inv.copy(gun.group.quaternion).invert())
    for(const release of path.releases)release.setScalar(0)
    previous=-Infinity
    locked=false
    radii.copy(actor.radii)
    start=event.time
    travel=Math.max(.001,event.flight)
    landed=missing=Infinity
    group.position.copy(event.from)
    group.scale.setScalar(.91*Math.sqrt(event.power))
    guided?.(event,gun,socket,actor)
    group.visible=true
    offset.set(Math.sin(event.serial*1.78),Math.cos(event.serial*4.11),Math.sin(event.serial*3.47)).multiplyScalar(.185)
    fade.value=1
    aim(exposed())
    track(-travel)
  }
  function strike(event,field,spray){
    if(miss||landed!==Infinity||missing!==Infinity)return
    landed=event.time
    missing=Infinity
    followGun(landed-start)
    aim(!event.shield&&!event.broken)
    const protectedHit=event.shield||event.broken
    shock.value=radius*(protectedHit?.79:blast)
    if(protectedHit)field.strike(event,sites,weight,!!guided)
    else spray.burst(event,actor,sites,group,path.releases,weight)
    track(0)
  }
  function draw(time){
    const elapsed=time-start
    if(missing===Infinity)followGun(elapsed)
    if(landed===Infinity&&missing===Infinity){
      if(!miss&&(!actor.group.visible||actor.unit.hp<=0)||elapsed>=travel){
        // No simulation confirmation means no flash or phantom shield.
        missing=Math.min(time,start+travel)
        freeze=Math.min(-.001,elapsed-travel)
      }else aim(exposed())
    }
    const age=landed<Infinity?time-landed:Math.min(-.001,elapsed-travel)
    if(missing<Infinity){
      fade.value=1-smoothstep(time-missing,0,.2)
      fx.update(elapsed,freeze,travel)
      for(const mesh of solids)mesh.visible=false
    }else{
      fade.value=1-smoothstep(age-span,.74,1.18)
      if(actor.group.visible)track(age)
      fx.update(elapsed,age,travel)
    }
    group.visible=fade.value>0
    return group.visible
  }
  return {id,group,launch,strike,draw,get landed(){return Math.min(landed,missing)}}
}

export function createOrdnance(parent,actors){
  const root=new T.Group()
  root.name='Starfield ordnance'
  parent.add(root)
  const fields=actors.map(actor=>fieldResponse(root,actor)),spray=armorSpray(root)
  const live=new Map(),pool=[]
  let disposed=false
  function prime(){
    if(disposed||pool.length)return
    const mounted=new Set()
    for(const {unit} of actors){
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
    if(!round){
      if(pool.length>=capacity){
        // Recycle a cold weapon or the oldest cooling afterglow, in that order.
        const old=pool.find(r=>!r.active)??pool.reduce((a,b)=>a.landed<=b.landed?a:b)
        live.delete(old.serial)
        pool.splice(pool.indexOf(old),1)
        disposeTree(old.group)
      }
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
      round.strike(event,fields[event.target],spray)
    }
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
  return {prime,shot,hit,update,dispose}
}
