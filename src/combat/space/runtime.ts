import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {classes} from './classes.js'
import {girth,hush,isCapital,mannerOf,release} from './finale.js'
import {hardpoints} from './hardpoints.js'
import {fleetImpacts} from './impactStrips.js'
import {melee} from './melee.js'
import {hulks} from './hulks.js'
import {supportingFire} from './support.js'
import {assignCover,fleetArtillery} from './artillery.js'
import {impulse,orbitCamera} from './direction.js'
import {flightPath} from './flight.js'
import {fleetExhaust} from './engines.js'
import {fleetDebris} from './debris.js'
import {orbit} from './orbit.js'
import {panorama} from './panorama.js'
import {asteroidBelt} from './asteroids.js'
import {turbineRings} from './rotors.js'
import {battery,shield} from './ordnance.js'
import {fieldOf,spacePlan,weaponOf} from './plan.js'
import {buildShip} from './ships.js'
import {transit} from './transit.js'
import {fighterScreen} from './swarm.js'

function lamp(color,distance){
  return {position:[0,0,0],color:new T.Color(color),intensity:0,distance}
}
function place(lamp,position,power){
  position.toArray(lamp.position)
  lamp.intensity=power
}
function illumination(c){
  const muzzle=lamp(c.colors[1],5),field=lamp(fieldOf(c.fieldId).colors[1],7),hot=lamp('#ff8732',6)
  const rear=lamp(classes[c.attacker].paint,4),front=lamp(classes[c.defender].paint,4)
  const cold=lamp('#97c6ff',7)
  const p=new T.Vector3()
  function engine(t,ship,light,gain){
    p.set(-ship.radii.x*.78,.47,.29).applyQuaternion(ship.group.quaternion).add(ship.group.position)
    place(light,p,(3.4+.42*Math.sin(t*17))*gain)
  }
  return {lights:[muzzle,field,hot,rear,front,cold],tint:muzzle.color,shieldTint:field.color,engine:(t,attacker,defender,a,d)=>{
    engine(t,attacker,rear,a)
    engine(t,defender,front,d)
    // A cold rim from behind the battle cuts the hulls out of the cloud.
    p.copy(attacker.group.position).lerp(defender.group.position,.5)
    p.y+=9;p.z-=15
    cold.distance=90
    place(cold,p,a||d?92:0)
  },flash:({charge,muzzle:shot,hit,breach},from,point,to,active)=>{
    place(muzzle,p.copy(from).addScalar(.39),8*charge+27*shot)
    place(field,p.copy(point).addScalar(.62),active*(3.7+58*hit))
    place(hot,p.copy(to).addScalar(.36),54*breach)
  },core:(at,power,size,color)=>{
    // A dying reactor outshines every other lamp and reaches the neighbours.
    if(power<=0){hot.distance=6;hot.color.set('#ff8732');return}
    place(hot,at,power)
    hot.distance=size
    hot.color.copy(color)
  }}
}

function vessel(group,plan,unit){
  const body=buildShip(group,unit.key,plan.config.compact)
  const flight=flightPath(plan,unit)
  let arrive,wear
  const nose=new T.Vector3(),radii=new T.Vector3(...classes[unit.key].radii)
  function update(t){
    const drive=flight(t,body,nose)
    arrive?.(t)
    wear(t)
    body.power(t*plan.rate,drive)
    return body.group.visible?drive:0
  }
  const actor={...body,unit,flight,update,radii,drive:1,charge:1,guns:hardpoints(unit.key)}
  // Weapon planning resolves the lethal impact on the solid hull before
  // the wreck is split. This also handles a ship firing its last round.
  actor.prepare=(packets,world)=>{
    wear=body.coat(world,plan,unit,packets)
    const fatal=unit.lethal
    const impact=fatal?packets[fatal.battery].anchors[fatal.index]:null
    arrive=transit(group,plan,unit,flight,body,impact)
  }
  if(plan.config.tactic==='raid')assignCover(actor)
  return actor
}

// The strongest dying core of this moment: its darkness, flash and fire.
function reactors(plan,actors){
  const dying=actors.filter(a=>a.unit.core<Infinity)
  const state={dark:0,flash:0,at:new T.Vector3()},tint=new T.Color(),fire=new T.Color()
  return (t,lighting)=>{
    state.dark=state.flash=0
    let best=0,lamp=0,reach=0
    for(const {unit,flight} of dying){
      const age=(t-unit.core)*plan.rate,big=isCapital(unit.key),weight=big?1:.22
      if(t<unit.destroyed)continue
      const manner=mannerOf(unit.key),flash=release(age)*weight
      state.dark=Math.max(state.dark,big?hush(age):0)
      state.flash=Math.max(state.flash,flash)
      const blaze=age<0?(big?34+22*Math.sin(age*41)*Math.sin(age*17):16)*(1-hush(age)):15*Math.exp(-.8*age)*weight+1300*flash
      if(blaze<=best)continue
      best=lamp=blaze
      reach=girth(unit.key)*(age<0?2.2:3+9*release(age*.4))
      flight.at(t,state.at)
      tint.set(manner.fire).lerp(fire.set(manner.core),Math.min(1,flash*1.6))
    }
    lighting.core(state.at,lamp,reach,tint)
    return state
  }
}

function highlights(plan,actors,packets,lighting,framing,post){
  const {shots,strikes,config:c}=plan,reactor=reactors(plan,actors)
  return t=>{
    const force=impulse(plan,t)
    const impact=shots.findLast(shot=>t>=shot.contact)??shots[0]
    const strike=strikes.findLast(shot=>t>=shot.contact)
    const hitPacket=packets[impact.battery]
    const muzzlePacket=packets[force.battery]
    const site=hitPacket.contacts.points[impact.index]
    const plate=strike?packets[strike.battery].contacts.destinations[strike.index]:hitPacket.to
    const {attacker,from}=muzzlePacket,{defender}=hitPacket
    lighting.engine(t,attacker,defender,attacker.drive,defender.drive)
    lighting.tint.set(muzzlePacket.primary?c.colors[1]:weaponOf(muzzlePacket.salvo.weaponId).colors[1])
    lighting.shieldTint.set(fieldOf(defender.unit.fieldId).colors[1])
    lighting.flash(force,from,site,plate,defender.charge)
    const {shake,breach,hit,muzzle}=force
    post.impact=.52*shake
    post.bloomSpike=.33*shake
    post.whiteout=.071*shake
    post.rush=.46*shake
    post.blur=framing.mode==='cinema'?.29*shake:0
    const heart=reactor(t,lighting)
    post.exposureBoost=1-.62*heart.dark
    post.whiteout+=.1*heart.flash*heart.flash
    post.bloomSpike+=.3*heart.flash-.2*heart.dark
    post.rush+=.4*heart.flash
    const focus=breach>hit?plate:muzzle>hit?from:site
    if(heart.flash>.05)post.contact=heart.at.toArray()
    else focus.toArray(post.contact)
  }
}

export function createSpaceCombat(input){
  const plan=spacePlan(input),{config:c,duration}=plan
  const group=new T.Group(),sky=new T.Group()
  group.name='Space Combat'
  sky.name='Orbit'
  group.add(sky)
  const world=panorama(c.seed)
  const drift=orbit(sky,c.seed,c.compact,world)
  const actors=plan.units.map(unit=>vessel(group,plan,unit))
  const exhaust=fleetExhaust(group,actors,c.compact)
  const belt=asteroidBelt(group,plan,actors)
  const rings=turbineRings(group,actors,plan)
  const chips=[]
  const packets=plan.batteries.map(salvo=>battery(group,plan,actors,salvo,chips))
  for(const actor of actors)actor.prepare(packets,world)
  const artillery=fleetArtillery(group,actors,packets,plan)
  const secondary=supportingFire(plan,actors)
  const screen=fighterScreen(group,plan,actors,secondary)
  const graves=hulks(group,plan,actors)
  const crossfire=melee(group,plan,actors,screen.pilots)
  const fragments=fleetDebris(group,chips,plan.rate)
  const fields=actors.map(actor=>shield(plan,actor,packets)).filter(Boolean)
  // Keep the lightest duels on their native strips without a staging buffer.
  const impacts=packets.length>=4?fleetImpacts(group,actors):null
  const framing={width:1,height:1,mode:c.camera}
  const post={contact:[0,0,0]},lighting=illumination(c)
  const highlight=highlights(plan,actors,packets,lighting,framing,post)
  function update(seconds){
    const t=Math.max(0,Math.min(seconds,duration))
    drift(t*plan.rate)
    for(const actor of actors)actor.drive=actor.update(t)
    belt(t)
    exhaust(t,plan.rate)
    rings?.(t)
    screen(t)
    for(const packet of packets)packet.update(t)
    artillery?.(t)
    fragments?.(t)
    crossfire?.(t)
    graves?.(t)
    for(const field of fields)field.update(t)
    impacts?.()
    highlight(t)
  }
  function recolor(next){
    c.colors=next.slice(0,3)
    lighting.tint.set(c.colors[1])
    for(const packet of packets)if(packet.primary)packet.recolor(c.colors)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    for(const field of fields)field.dispose()
    for(const packet of packets)packet.dispose()
    disposeTree(group)
  }
  update(0)
  const {durability,...key}=c
  const {attacker,defender,from,to,point,normal,radii,contacts}=packets[0]
  return {group,sky,plan,framing,duration,update,recolor,dispose,mistSupported:false,
    ships:{attacker,defender,from,to,point,normal,radii,contacts,actors,packets,secondary},getLights:()=>lighting.lights,
    getCamera:orbitCamera(plan,framing,actors,screen.pilots),getPostFx:()=>post,
    get previewKey(){return JSON.stringify({...key,colors:c.colors,camera:framing.mode})}}
}
