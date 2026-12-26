import * as T from 'three'
import {createSpaceField,createSpaceTargets,createSpaceWeapon} from '../../packs/space/fleet.js'
import {fieldExtent} from '../../packs/space/timing.js'
import {classes} from './classes.js'
import {poseOf} from './stance.js'
import {solveSalvo} from './ballistics.js'
import {smooth} from '../math.js'
import {assignGun,gunPulse,muzzleAt} from './hardpoints.js'
import {firstPlate,hullAnchors,hullDebris} from './debris.js'
import {contactPoint} from './flight.js'

// The shield draws in the ship's frame and the ammunition in world space.
// Convert each impact and its own outgoing normal once per frame.
function worldTargets(local,center,rotation,anchors){
  const vectors=()=>local.points.map(()=>new T.Vector3())
  const points=vectors(),normals=vectors(),destinations=vectors()
  function update(){
    local.update()
    for(let i=0;i<local.count;i++){
      points[i].copy(local.points[i]).applyQuaternion(rotation).add(center)
      normals[i].copy(local.normals[i]).applyQuaternion(rotation)
      destinations[i].copy(anchors[i]).applyQuaternion(rotation).add(center)
    }
  }
  update()
  return {points,normals,destinations,count:local.count,delay:local.delay,update}
}

function socket(key,slot,broadside){
  const ship=classes[key]
  if(!broadside)return new T.Vector3(ship.nose,0,0)
  const station=slot%5
  if(key==='rampart')return new T.Vector3(-3.51+1.24*station,.82,2.71-.035*station)
  if(key==='vesper')return new T.Vector3(-2.21+.73*station,.43,2.41-.072*station)
  if(key==='meridian')return new T.Vector3(-.91+.78*station,.86-.05*station,3.35)
  return new T.Vector3((station-2)*ship.nose*.2,.04,ship.radii[2]*.49)
}

const weight=c=>c.response==='raise'?1.65:c.response==='impact'?1.43:1
const spare=c=>({group:new T.Object3D(),nose:new T.Vector3(),flight:c.flight})
const visual=c=>({combat:true,struckSide:true,quality:c.compact?'eco':'high',mode:c.response})
const origin=new T.Vector3()

export function battery(group,plan,actors,salvo,chips){
  const {config:c,rate}=plan
  const attacker=actors[salvo.origin],defender=actors[salvo.target]
  const {radii}=defender
  const slot=salvo.gun+salvo.round,broadside=poseOf(c)==='broadside'
  const muzzle=socket(attacker.unit.key,slot,broadside),bow=socket(defender.unit.key,slot,broadside)
  const gun=assignGun(attacker,slot,broadside)
  const wreck=salvo.strikes[0]?.contact>defender.unit.destroyed
  if(wreck)bow.multiplyScalar(.16)
  const from=new T.Vector3(),to=new T.Vector3(),source=new T.Vector3()
  const surface=new T.Vector3(),outward=new T.Vector3(),inverse=new T.Quaternion()
  const seed=c.seed+salvo.id*10247
  function aim(a,b,t){
    to.copy(bow).applyQuaternion(b.quaternion).add(b.position)
    if(gun)muzzleAt(gun,a,to,gunPulse(salvo,t,rate),from)
    else from.copy(muzzle).applyQuaternion(a.quaternion).add(a.position)
    source.subVectors(from,b.position).applyQuaternion(inverse.copy(b.quaternion).invert())
    contactPoint(source,bow,origin,radii,surface,outward)
  }
  const a=spare(attacker),b=spare(defender)
  function sample(t){
    a.flight(t,a,a.nose)
    b.flight(t,b,b.nose)
    aim(a.group,b.group,t)
  }
  if(!wreck&&salvo.strikes.length){
    sample(salvo.strikes[0].contact)
    firstPlate(defender.armor,source,bow)
  }
  sample(salvo.contact)
  const targets=createSpaceTargets({id:salvo.weaponId,seed,spread:c.spread*.01,point:surface,
    normal:outward,center:origin,radii,from:source,to:bow})
  const anchors=hullAnchors(defender.armor,salvo,targets,sample,bow)
    .map((point,i)=>salvo.strikes[i]?.contact>defender.unit.destroyed&&point!==bow?
      point.clone().multiplyScalar(.16):point)
  const path=solveSalvo(salvo,targets,sample,a,b,gun,from,rate)
  hullDebris(chips,{...salvo,config:c},defender.flight,anchors)
  const contacts=worldTargets(targets,defender.group.position,defender.group.quaternion,anchors)
  const point=contacts.points[0],normal=contacts.normals[0]
  const primary=attacker.unit.left&&attacker.unit.index===0
  const weapon=createSpaceWeapon(group,{...visual(c),seed,id:salvo.weaponId,from,to,point,normal,
    targets:contacts,path,colors:primary?c.colors:undefined,mode:c.response==='raise'?'impact':c.response,
    scale:(.82+.18*c.force/100)*Math.sqrt(weight(c))})
  function update(t){
    aim(attacker.group,defender.group,t)
    if(gun&&path){
      path.track(t,attacker.group,to,from)
      source.subVectors(from,defender.group.position).applyQuaternion(inverse)
      contactPoint(source,bow,origin,radii,surface,outward)
    }
    contacts.update()
    weapon.update((t-plan.entry)*rate,(t-salvo.contact)*rate,salvo.flight*rate)
  }
  return {salvo,gun,path,anchors,primary,targets,contacts,attacker,defender,from,to,point,normal,radii,
    update,dispose:weapon.dispose,recolor:weapon.recolor}
}

export function shield(plan,actor,packets){
  const {config:c,rate}=plan
  const {unit}=actor
  const salvos=unit.incoming
  if(!salvos.length)return null
  const first=salvos[0],last=unit.shots.at(-1)
  const ids=c.response==='break'?[first.weaponId]:[...new Set(salvos.map(s=>s.weaponId))]
  const layers=ids.map(id=>shieldLayer(c,unit,actor,packets[salvos.find(s=>s.weaponId===id).id]))
  function update(t){
    const active=c.response==='break'?first:salvos.findLast(s=>t>=s.contact-.28/rate)??first
    const age=(t-active.contact)*rate,elapsed=(t-plan.entry)*rate,tail=(t-last.contact)*rate
    if(t>=unit.destroyed){
      actor.charge=0
      for(const layer of layers)layer.hide()
      return
    }
    // Hold the hull in silhouette between hits. The full charge remains
    // mechanical, while its visible envelope rises around a real contact.
    const gain=visibleCharge(c,age,(t-active.shots.at(-1).contact)*rate)
    for(const layer of layers)layer.update(packets[active.id],elapsed,age,tail,gain)
    actor.charge=c.response==='raise'?fieldExtent(elapsed,tail,true):
      c.response==='break'?Math.min(1,Math.max(0,1-age)):1
  }
  return {update,dispose:()=>layers.forEach(l=>l.dispose())}
}

function visibleCharge(c,age,last){
  if(c.response==='raise')return .8
  const charge=smooth((age+.45)/.42)
  const decay=1-smooth((last-.12)/(c.response==='break'?1.39:1.04))
  const idle=c.response==='absorb'?.3:0
  return Math.max(idle,charge*decay)
}

function shieldLayer(c,unit,actor,packet){
  const {count,delay}=packet.targets
  const group=new T.Group(),radii=actor.radii
  actor.group.add(group)
  const weaponId=packet.salvo.weaponId
  const vectors=()=>Array.from({length:count},()=>new T.Vector3())
  const targets={count,delay,points:vectors(),normals:vectors(),destinations:vectors()}
  const field=createSpaceField(group,{...visual(c),seed:c.seed+unit.id*371,id:unit.fieldId,weaponId,
    center:origin,radii,point:targets.points[0],normal:targets.normals[0],targets,impact:true,
    force:weight(c)*c.force/(count>1?132:100),shockRadius:Math.sqrt(weight(c))})
  function update(current,elapsed,age,tail,gain){
    group.visible=gain>.0001&&current.salvo.weaponId===weaponId
    if(!group.visible)return
    const sites=current.targets
    for(let i=0;i<count;i++){
      targets.points[i].copy(sites.points[i])
      targets.normals[i].copy(sites.normals[i])
      targets.destinations[i].copy(sites.destinations[i])
    }
    field.update(elapsed,age,tail,gain)
  }
  return {update,hide:()=>{group.visible=false},dispose:field.dispose}
}
