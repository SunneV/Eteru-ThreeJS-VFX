import * as T from 'three'
import {smooth,stream} from '../math.js'
import {armorPoint} from './screenShots.js'

const vec=()=>new T.Vector3(),{min,max}=Math

function countershot(plan,actor,gun,index,pilots,launch,miss,sign){
  const center=vec(),q=new T.Quaternion(),rate=plan.rate
  actor.flight.at(launch,center,q)
  const mount=gun.pivot.clone().applyQuaternion(q)
  const pivot=mount.clone().add(center)
  mount.normalize()
  const flight=distance=>min(.57,.059+.017*distance)/rate
  const p=vec(),heading=vec(),rotation=new T.Quaternion()
  let selected,score=-Infinity,contact=0
  for(const pilot of pilots){
    if(launch<pilot.launch+.44/rate)continue
    pilot.sample(launch,p)
    let time=launch
    for(let i=0;i<3;i++){
      time=launch+flight(p.distanceTo(pivot))
      pilot.sample(time,p)
    }
    const distance=p.distanceTo(pivot)
    if(distance<3.17||distance>33||time>plan.duration-.18/rate)continue
    const facing=heading.subVectors(p,pivot).normalize().dot(mount)
    if(facing<.1)continue
    const rank=facing-.018*distance
    if(rank<score)continue
    selected=pilot
    contact=time
    score=rank
  }
  if(!selected)return
  selected.sample(contact,p,rotation)
  const aim=p.clone()
  if(miss){
    const shift=vec().subVectors(p,pivot).normalize()
    const axis=Math.abs(shift.y)<.9?vec().set(0,1,0):vec().set(1,0,0)
    aim.add(shift.cross(axis).setLength(sign*1.48))
  }
  const sampleBody={group:{position:center,quaternion:q}}
  const from=actor.cover(index,aim,1,vec(),sampleBody)
  const local=vec(),normal=vec(),to=aim.clone()
  if(!miss){
    const origin=from.clone().sub(p).applyQuaternion(rotation.clone().invert()).divideScalar(selected.scale)
    const impact=armorPoint(selected.armor,origin,local)
    if(!impact)return
    local.copy(impact.point).multiplyScalar(selected.scale)
    normal.copy(impact.face.normal)
    if(normal.dot(origin)<0)normal.negate()
    to.copy(local).applyQuaternion(rotation).add(p)
  }
  return {pilot:selected,target:actor,outcome:miss?'miss':'fighter',left:actor.unit.left,
    index,launch,contact,from,to,local,normal,cover:true,offset:aim.sub(p)}
}

function director(actor,index,orders,rate){
  const target=vec(),previous=vec(),origin=vec()
  function lead(t,shot,out){
    shot.pilot.sample(t+shot.contact-shot.launch,out)
    out.add(shot.offset)
  }
  return t=>{
    if(t>=actor.unit.destroyed||t<actor.unit.arrival)return
    const last=orders.findLast(shot=>t>=shot.launch)
    const next=orders.find(shot=>t<shot.launch)
    const elapsed=last?(t-last.launch)*rate:Infinity
    if(!next&&elapsed>.93||!last&&next.launch>t+1.1/rate)return
    if(last)lead(t,last,target)
    if(next){
      lead(t,next,previous)
      const slew=last?smooth((t-last.launch)/(next.launch-last.launch)):1
      target.lerp(previous,slew)
    }
    actor.cover(index,target,elapsed<.42?Math.exp(-elapsed*13):0,origin)
  }
}

// A fixed turret keeps the same index and slews to the next predicted
// intercept, even on a seek. The live pose is never used to launch a shot.
export function screenCover(plan,actors,pilots,events){
  const tracks=[]
  if(plan.config.tactic==='raid'&&plan.config.returnFire){
    const {rate}=plan
    for(const actor of actors){
      if(!actor.cover||actor.unit.left)continue
      const mounts=actor.guns.filter(gun=>gun.cover)
      for(const [index,gun] of mounts.entries()){
        const random=stream(plan.config.seed,5871+actor.unit.id*21+index)
        const orders=[]
        const step=(1.34+.23*random())/rate
        const start=plan.entry+(.63+index*.253+.09*random())/rate
        const end=min(plan.duration-.26/rate,actor.unit.destroyed)
        for(let launch=start;launch<end;launch+=step){
          const miss=(orders.length+index)%3!==1
          const shot=countershot(plan,actor,gun,index,pilots,launch,miss,random()<.5?1:-1)
          if(!shot)continue
          orders.push(shot)
          events.push(shot)
        }
        if(orders.length)tracks.push(director(actor,index,orders,rate))
      }
    }
  }
  return t=>{for(const track of tracks)track(t)}
}
