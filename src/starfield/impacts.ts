import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {createSpaceField} from '../packs/space/fleet.js'
import {maxWakes} from '../packs/space/wake.js'
import {fleetDebris} from '../combat/space/debris.js'
import {mulberry32} from '../core/rng.js'

interface ImpactState {
  actor?:{group:T.Object3D}
  weapon?:string
  split?:boolean
  protectedHit?:boolean
  broken?:boolean
  opening?:boolean
  entry?:T.Vector3
  count?:number
  size?:number
  seed?:number
}


export const penetrationDelay=.063

function carry(unit,out){
  const {velocity=0,heading=0,climb=0}=unit
  return out.set(velocity*Math.cos(heading),climb,velocity*Math.sin(heading))
}

// The contacts live in the hull's coordinates. Repeated hits wake the
// existing field, even when the next battery has a different fire pattern.
export function fieldResponse(parent,actor){
  const root=new T.Group()
  root.name='Shield response · '+actor.unit.key
  root.visible=false
  parent.add(root)
  const point=new T.Vector3(),normal=new T.Vector3()
  const records=Array.from({length:maxWakes*2},()=>({point:new T.Vector3(),at:-Infinity,age:0,weight:0}))
  const contacts=[],layers=new Map()
  const drift=new T.Vector3(),release=new T.Vector3()
  let cursor=0,current,start,gain,detached
  function layer(mode){
    if(layers.has(mode))return layers.get(mode)
    const group=new T.Group(),broken=mode==='break'
    root.add(group)
    const fx=createSpaceField(group,{id:actor.fieldId,seed:actor.fieldId+actor.unit.id*151,
      center:new T.Vector3(),radii:actor.radii,point,normal,mode,combat:true,quality:'eco',lod:2,
      force:broken?1.58:1.13,shockRadius:broken?1.06:.64,veil:1,spall:broken?.81:.47})
    const u=(group.getObjectByName('Contact star') as RenderNode).material.uniforms
    u.strikeSites.value=u.strikeSites.value.map(()=>new T.Vector3())
    const response={group,fx,u,broken,life:broken?2.12:1.58}
    layers.set(mode,response)
    return response
  }
  function strike(event,sites,weight,explosive){
    const {time,power,broken}=event
    if(current)current.group.visible=false
    current=layer(broken?'break':'absorb')
    current.group.visible=true
    root.visible=true
    start=time
    detached=false
    gain=(broken?.67:.61)*Math.sqrt(power)
    const {u}=current
    u.fieldShots.value=sites.count
    u.fieldDelay.value=sites.delay
    u.explosive.value=explosive?1:0
    u.amplitude.value=(broken?1.18:.93)*Math.sqrt(power*weight)
    u.reach.value=(broken?1.08:.62)*(explosive?1.22:1)
    point.copy(sites.points[0])
    normal.copy(sites.normals[0])
    for(let i=0;i<sites.count;i++){
      const record=records[cursor++%records.length]
      record.at=time+i*sites.delay
      u.strikeSites.value[i].copy(sites.points[i])
      record.point.copy(sites.points[i])
      record.weight=weight*power
    }
    align()
  }
  function align(){
    root.position.copy(actor.group.position)
    root.quaternion.copy(actor.group.quaternion)
  }
  function update(time){
    if(!root.visible)return
    const age=time-start
    if(age>=current.life||(!actor.group.visible&&!current.broken)){root.visible=false;return}
    // Separate the broken facets from a rolling hull after the first flash.
    if(!current.broken||age<.2)align()
    else{
      if(!detached){
        detached=true
        align()
        carry(actor.unit,drift)
        release.copy(root.position).addScaledVector(drift,.2-age)
      }
      root.position.copy(release).addScaledVector(drift,age-.2)
    }
    contacts.length=0
    for(const entry of records){
      entry.age=time-entry.at
      if(entry.age>=0&&entry.age<1.88)contacts.push(entry)
    }
    contacts.sort((a,b)=>a.age-b.age)
    const fade=1-T.MathUtils.smoothstep(age,current.life-.45,current.life)
    current.fx.update(time,age,age,gain*fade,contacts)
  }
  function prime(){
    if(current)return
    for(const mode of ['absorb','break'])layer(mode).group.visible=false
  }
  return {strike,update,prime}
}

// Queue the local plate of each delayed sub-shot. It detaches from the
// moving hull at its own contact time, then coasts independently in space.
export function armorSpray(parent,sparks){
  const chips=Array.from({length:96},()=>({point:new T.Vector3(),motion:new T.Vector3(),
    velocity:new T.Vector3(),contact:Infinity,life:1,heat:0,size:0,spin:0}))
  const pending=Array.from({length:4*maxWakes},():{point:import('three').Vector3,normal:import('three').Vector3,source:import('three').Vector3,contact:number} & ImpactState=>({point:new T.Vector3(),normal:new T.Vector3(),
    source:new T.Vector3(),contact:Infinity}))
  const show=fleetDebris(parent,chips,1)
  const p=new T.Vector3(),q=new T.Quaternion(),spot=new T.Vector3(),drift=new T.Vector3()
  const n=new T.Vector3(),reflection=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3()
  let cursor=0,nextShot=0
  show(0)
  function eject(shot){
    const {actor,contact,source,point,normal,size,count,seed}=shot
    const next=mulberry32(seed)
    carry(actor.unit,drift)
    if(actor.livePose&&!shot.protectedHit){
      // A plate on a banking wing also inherits the wingtip velocity.
      actor.livePose.at(contact-1/30,p,q)
      x.copy(point).applyQuaternion(q)
      actor.livePose.at(contact,p,q)
      x.sub(y.copy(point).applyQuaternion(q))
      drift.addScaledVector(x,-30)
    }else if(actor.livePose)actor.livePose.at(contact,p,q)
    else{
      p.copy(actor.group.position)
      q.copy(actor.group.quaternion)
    }
    if(shot.protectedHit){
      sparks.field(shot,p,q,drift)
      shot.contact=Infinity
      return
    }
    spot.copy(point).applyQuaternion(q).add(p)
    if(shot.opening){
      sparks?.pierce(shot,p,q,drift,penetrationDelay)
      spot.addScaledVector(drift,penetrationDelay)
      shot.contact+=penetrationDelay
    }
    n.copy(normal).applyQuaternion(q).normalize()
    reflection.subVectors(spot,source).normalize()
    if(reflection.dot(n)>0)n.negate()
    reflection.reflect(n)
    x.set(0,1,0)
    if(Math.abs(n.y)>.94)x.set(1,0,0)
    x.cross(n).normalize()
    y.crossVectors(n,x)
    sparks?.metal(shot,spot,drift,n,reflection,x,y)
    for(let i=0;i<count;i++){
      const chip=chips[cursor++%chips.length]
      const angle=next()*Math.PI*2,spread=.94+next()*4.1
      chip.contact=shot.contact
      chip.life=.51+.67*next()
      chip.heat=.82+.18*next()
      chip.spin=17*next()-8
      chip.size=(.044+.144*next()**2)*size
      chip.point.copy(spot)
      chip.motion.copy(reflection).multiplyScalar(1.7+next()*3.4)
        .addScaledVector(n,1.3+next()).addScaledVector(x,spread*Math.cos(angle))
        .addScaledVector(y,spread*Math.sin(angle)).multiplyScalar(size)
      chip.velocity.copy(chip.motion).add(drift)
    }
    shot.contact=Infinity
  }
  function burst(event,actor,sites,group,releases,weight,breach?){
    const protectedHit=!breach&&(event.shield||event.broken)
    if(protectedHit&&!sparks)return
    for(let slot=0;slot<sites.count;slot++){
      const shot=pending[nextShot++%pending.length]
      shot.actor=actor
      shot.weapon=event.weapon
      shot.split=sites.count
      shot.protectedHit=protectedHit
      shot.broken=event.broken
      shot.opening=!!breach
      if(breach){
        shot.entry??=new T.Vector3()
        shot.entry.copy(breach.points[slot])
      }
      shot.contact=event.time+slot*sites.delay
      shot.point.copy(sites.points[slot])
      shot.normal.copy(sites.normals[slot])
      shot.source.copy(releases[slot]).multiplyScalar(group.scale.x).add(group.position)
      shot.count=Math.max(3,Math.round((8+11*weight)/sites.count))
      shot.size=Math.sqrt(event.power*weight)
      shot.seed=event.serial*24811+slot*139
      if(!slot)eject(shot)
    }
  }
  function draw(time){
    for(const shot of pending)if(time>=shot.contact){
      if(shot.actor.group.visible)eject(shot)
      else shot.contact=Infinity
    }
    show(time)
  }
  return {burst,draw}
}
