import {Color,Vector3} from 'three'
import {mannerOf} from '../combat/space/finale.js'
import {mulberry32} from '../core/rng.js'
import {shieldTint} from './shieldStyle.js'
import {vents} from './vents.js'
import {sparkStream} from './sparkStream.js'
import {mineralSpray} from './rockImpactFX.js'
import {flakSpray} from './flak.js'
import {hullBreaches,ruptureFor} from './hullBreaches.js'

const tau=Math.PI*2

// The same impact anchor drives the field, plate chips and light. The
// free fragments share one transparent draw. A second draw is only needed
// while a damaged ship is venting from one or more open ruptures.
export function createSparks(parent,seed,quality?){
  const pool=sparkStream(parent)
  const leaks=vents(pool,seed,quality)
  const wounds=hullBreaches(parent,pool,seed,quality)
  const a=new Vector3(),b=new Vector3(),axis=new Vector3()
  const e=new Vector3(),f=new Vector3(),center=new Vector3(),drift=new Vector3()
  const tint=new Color(),hot=new Color(),color=new Color()
  function count(n){
    return Math.max(2,Math.round(n*(quality?.density??1)))
  }
  function field(shot,p,q,carry){
    const {actor,seed:serial,point,size,broken,contact,split}=shot
    const next=mulberry32(seed^serial)
    const n=count((broken?132:49)*size/split)
    const r=actor.radii
    axis.copy(point).divide(r).normalize()
    e.set(0,1,0)
    if(Math.abs(axis.y)>.9)e.set(1,0,0)
    e.cross(axis).normalize()
    f.crossVectors(axis,e)
    a.copy(axis).multiply(r).multiplyScalar(1.014).applyQuaternion(q)
    tint.set(shieldTint(actor)).convertLinearToSRGB()
    hot.setRGB(.86,.95,1)
    for(let i=0;i<n;i++){
      const angle=tau*next(),energy=next()
      b.copy(e).multiplyScalar(Math.cos(angle)).addScaledVector(f,Math.sin(angle))
        .multiply(r).multiplyScalar(1.014).applyQuaternion(q)
      const rate=Math.min(6.6,(5+energy*14)*size/b.length())
      const life=(broken?.54:.27)+next()*(broken?1.03:.56)
      const release=broken?.044+next()*.14:life
      const width=(.013+next()**3*.068)*size
      color.copy(tint).lerp(hot,next()**4)
      pool.add(p,contact,a,life,b,rate,carry,release,color,width)
    }
  }
  function pierce(shot,p,q,carry,delay){
    // A very short jet of plasma crosses the open space between the
    // ruptured screen and the plate. It stops at the impact point.
    center.copy(shot.entry).applyQuaternion(q).add(p)
    a.subVectors(shot.point,shot.entry).applyQuaternion(q)
    tint.set(shieldTint(shot.actor)).convertLinearToSRGB()
    b.setScalar(0)
    pool.add(center,shot.contact,a,delay*2.5,b,-1,carry,delay,tint,.085*shot.size)
  }
  function metal(shot,spot,carry,normal,reflection,x,y){
    const {contact,seed:serial,size,split}=shot
    const next=mulberry32(seed^serial)
    const profile=ruptureFor(shot.weapon)
    const n=count(92*size/split)
    tint.copy(profile.tint)
    hot.setRGB(1,.91,.56)
    center.copy(spot).addScaledVector(normal,.025)
    for(let i=0;i<n;i++){
      const angle=tau*next(),scatter=next(),energy=.36+next()**2*.96
      const speed=(2+next()*7)*size*energy*profile.speed
      a.copy(reflection).multiplyScalar(.36+.58*(1-scatter))
        .addScaledVector(normal,.12+next()*.28)
        .addScaledVector(x,Math.cos(angle)*scatter*profile.spread)
        .addScaledVector(y,Math.sin(angle)*scatter*profile.spread)
        .normalize().multiplyScalar(speed)
      b.copy(a).multiplyScalar(.48+next()*2.2)
      const life=.29+next()**1.5*1.12
      const width=(.018+next()**2*.061)*size
      color.copy(tint).lerp(hot,next()**2)
      pool.add(center,contact,a,life,b,0,carry,0,color,width)
    }
  }
  function reactor(actor,event){
    const {unit,group}=actor,{capital,time}=event
    const next=mulberry32(seed+91+unit.id*813)
    const n=count(capital?426:214)
    const {fire,hot:ember}=mannerOf(unit.key)
    tint.set(fire).convertLinearToSRGB()
    hot.set(ember).convertLinearToSRGB()
    drift.set(Math.cos(unit.heading)*unit.velocity,unit.climb??0,Math.sin(unit.heading)*unit.velocity)
      .multiplyScalar(.35)
    center.copy(group.position).addScaledVector(drift,time-unit.deadAt)
    for(let i=0;i<n;i++){
      const azimuth=next()*tau
      const y=(next()*2-1)*(i%3===0?1:.21),r=Math.sqrt(1-y*y)
      const energy=.26+next()**2*.96
      a.set(r*Math.cos(azimuth),y,r*Math.sin(azimuth)).applyQuaternion(group.quaternion)
        .multiplyScalar((capital?14:10)*energy)
      b.copy(a).multiplyScalar(.92+next()*1.7)
      const life=.64+next()*(capital?1.78:1.04)
      color.copy(tint).lerp(hot,next()**2)
      pool.add(center,time+next()*.074,a,life,b,0,drift,0,color,.019+next()**4*.105)
    }
  }
  function draw(time){
    leaks.update(time)
    wounds.update(time)
    pool.draw(time)
  }
  return {field,metal,pierce,reactor,rock:mineralSpray(pool,seed,quality),flak:flakSpray(pool,seed,quality),
    fault:leaks.open,breach:wounds.breach,prime:wounds.prime,draw}
}
