import * as T from 'three'
import {fieldExtent} from '../../packs/space/timing.js'
import {cutOff} from '../../packs/space/patterns.js'
import {stream} from '../math.js'
import {classes} from './classes.js'
import {contactPoint} from './flight.js'
import {fieldOf} from './plan.js'

const {min,max,sqrt}=Math
const vec=()=>new T.Vector3(),zero=vec()

// Test the exposed part of a bow shield, and the expanding hole after a
// breach. The field itself keeps its primary hit, clock and charge.
export function protectedAt(plan,actors,target,contact,center,rotation,local){
  const {rate,config:c}=plan,{unit,radii}=target
  const salvos=unit.incoming
  if(!salvos.length)return false
  const active=c.response==='break'?salvos[unit.fall]:salvos.findLast(s=>contact>=s.contact-.28/rate)??salvos[0]
  const limit=cutOff(fieldOf(unit.fieldId).variant)
  if(limit>2&&c.response!=='raise'&&c.response!=='break')return true
  const site=vec(),source=vec(),bow=vec()
  const origin=actors[active.origin]
  origin.flight.at(contact,source)
  source.sub(center).applyQuaternion(rotation.clone().invert())
  bow.set(classes[unit.key].nose,0,0)
  contactPoint(source,bow,zero,radii,site,vec())
  const distance=site.divide(radii).distanceTo(local.clone().divide(radii))
  if(distance>limit-.02)return false
  if(c.response==='raise'){
    const tail=(contact-unit.shots.at(-1).contact)*rate
    return distance<fieldExtent((contact-plan.entry)*rate,tail,true)*2.5-.14
  }
  return c.response!=='break'||(contact-active.contact)*rate<.091+.33*distance
}

const gunner=new T.Raycaster()
export function armorPoint(shell,source,aim){
  gunner.ray.origin.copy(source)
  gunner.ray.direction.subVectors(aim,source).normalize()
  return gunner.intersectObject(shell,false)[0]
}

// A miss is tangent to a larger ellipsoid and continues beyond the ship.
// Its nearest point is never reused as a false impact.
export function nearMiss(origin,radii,sign,aim){
  const a=origin.clone().divide(radii)
  const d=a.length(),r=min(.96*d,1.26)
  if(r<=1.05)return false
  a.normalize()
  const tangent=vec().set(0,1,0)
  if(Math.abs(a.y)>.91)tangent.set(0,0,1)
  tangent.cross(a).normalize()
  const offset=r*r/d
  aim.copy(a).multiplyScalar(offset).addScaledVector(tangent,sign*sqrt(r*r-offset*offset)).multiply(radii)
  return true
}

function strafe(plan,actors,actor,shell,pilot,launch,barrel,miss,random){
  const {radii,unit}=actor,rate=plan.rate
  const position=vec(),pose=new T.Quaternion(),center=vec(),rotation=new T.Quaternion()
  pilot.sample(launch,position,pose)
  const from=vec().set(.343,.021,barrel*.425).multiplyScalar(pilot.scale).applyQuaternion(pose).add(position)
  actor.flight.at(launch,center)
  const dt=min(.58,.073+.0148*center.distanceTo(from))/rate
  const contact=launch+dt
  if(contact>=min(unit.destroyed,plan.duration))return
  actor.flight.at(contact,center,rotation)
  const origin=from.clone().sub(center).applyQuaternion(rotation.clone().invert())
  if(origin.clone().divide(radii).length()<1.09)return
  const aim=vec().set(.48*(random()-.5),.156*(random()-.5),.195*(random()-.5)).multiply(radii)
  const local=vec(),normal=vec()
  let outcome
  if(miss){
    if(!nearMiss(origin,radii,barrel,local))return
    outcome='miss'
  }else{
    contactPoint(origin,aim,zero,radii,local,normal)
    if(protectedAt(plan,actors,actor,contact,center,rotation,local)){
      outcome='shield'
    }else{
      const hit=armorPoint(shell,origin,aim)??armorPoint(shell,origin,zero)
      if(!hit)return
      outcome='hull'
      local.copy(hit.point)
      normal.copy(hit.face.normal)
      if(normal.dot(origin)<0)normal.negate()
    }
  }
  const to=local.clone().applyQuaternion(rotation).add(center)
  const direction=to.clone().sub(from)
  const length=direction.length()
  if(length<1.38||direction.normalize().dot(vec().set(1,0,0).applyQuaternion(pose))<.43)return
  return {pilot,target:actor,outcome,left:pilot.left,launch,contact,from,to,local,normal,barrel}
}

// Pick short firing windows by lead angle and range on the actual baked
// paths. A pair of independently timed guns can straddle the target.
function windows(plan,pilot,actor,random){
  const {rate}=plan
  const p=vec(),q=new T.Quaternion(),center=vec(),rotation=new T.Quaternion()
  const direction=vec(),heading=vec()
  const available=[],times=[]
  const end=min(plan.duration,actor.unit.destroyed)-.24/rate
  const start=max(pilot.launch+.57/rate,actor.unit.arrival+.21/rate)
  for(let t=start+random()*.097/rate;t<end;t+=.092/rate){
    pilot.sample(t,p,q)
    actor.flight.at(t+.24/rate,center,rotation)
    heading.set(1,0,0).applyQuaternion(q)
    direction.subVectors(center,p)
    const range=direction.length()
    if(range>36||range<3.12)continue
    const facing=heading.dot(direction.normalize())
    if(facing<.53)continue
    direction.negate().applyQuaternion(rotation.invert())
    const {role}=pilot
    const sector=role==='stern'?-direction.x:role==='dive'?direction.y:role==='rise'?-direction.y:
      role==='flank'?Math.abs(direction.z):direction.x
    const score=1.94*facing-.033*Math.abs(range-15)+.59*sector+random()*.111
    available.push({score,t})
  }
  available.sort((a,b)=>b.score-a.score)
  const bursts=plan.config.tactic==='raid'?4:2
  for(const {t} of available){
    if(times.some(f=>Math.abs(t-f)*rate<.86))continue
    times.push(t)
    if(times.length===bursts)break
  }
  return times
}

export function strikePlan(plan,actors,pilots){
  const events=[]
  const shells=actors.map(({armor})=>new T.Mesh(armor.geometry,armor.material))
  for(const pilot of pilots){
    const target=actors[pilot.target]
    const random=stream(plan.config.seed,(pilot.left?781:1631)+pilot.index)
    const volley=windows(plan,pilot,target,random)
    for(const [index,t] of volley.entries()){
      for(const wing of [0,1]){
        const launch=t+wing*(.069+.049*random())/plan.rate
        const miss=wing===1&&(pilot.index+index)%3!==0
        const shot=strafe(plan,actors,target,shells[pilot.target],pilot,launch,wing?1:-1,miss,random)
        if(shot)events.push(shot)
      }
    }
  }
  return events
}
