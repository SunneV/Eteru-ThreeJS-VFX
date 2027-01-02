import {Vector3} from 'three'
import {missilePoint} from '../../combat/flight.js'
import {firstContact} from '../targeting.js'
import {wallContact} from '../arena.js'

interface VolleyState {
  settled?:number
  cast?:unknown
  bonus?:boolean
  skip?:Set<unknown>
}


const next=new Vector3()
export const living=target=>target&&!target.barrierBroken&&!(target.hp<=0)

export function trajectory(id,variant,p,target,launch,index){
  const origin=new Vector3(),end=new Vector3(),side=new Vector3()
  const result={id,variant,p,target,origin,end,side,launch,index,
    age:0,flight:0,contact:0,x:0,y:0,z:0,radius:p.radius,roll:0,curve:0,targetHit:null}
  return result as typeof result & VolleyState
}

export function lift(s,x,y,z){
  s.origin.set(x,y,z)
  s.x=x
  s.y=y
  s.z=z
}

export function release(s,x,y,z){
  s.end.set(x,y,z)
  s.side.set(z-s.z,0,s.x-x).normalize()
  s.flight=Math.max(.18,s.origin.distanceTo(s.end)/s.p.speed)
  s.contact=s.launch+s.flight
}

// Sample Combat's flight curves once for physics, trails and mist. A fixed
// maximum chord length keeps tight spirals from cutting through thin cover.
export function fly(run,s,dt,ground=false){
  const {age,contact,launch}=s
  const stop=Math.min(contact,age)
  let t=Math.max(launch,age-dt)
  const span=s.flight/(s.variant==='spiral'?22:10)
  const type=s.variant==='spiral'?'bow':'volley'
  while(t<stop){
    t=Math.min(t+span,stop)
    missilePoint(s,type,t,next)
    const touch=ground?wallContact(run.walls,s.x,s.y,s.z,next.x,next.y,next.z,.08)
      :firstContact(run,s,next.x,next.y,next.z,s.skip)
    const u=Math.min(1,touch)
    const x=s.x+(next.x-s.x)*u,y=s.y+(next.y-s.y)*u,z=s.z+(next.z-s.z)*u
    run.mist?.emitProjectile(s.x,s.y,s.z,x,y,z,ground?s.radius*.32:s.radius,s.p.speed,1.3)
    s.x=x
    s.y=y
    s.z=z
    if(touch<=1)return true
  }
  return age>=contact
}
