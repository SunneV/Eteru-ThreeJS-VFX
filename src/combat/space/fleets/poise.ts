import * as T from 'three'
import {smooth} from '../../math.js'
import {flightPath} from '../flight.js'

// 0 at rest, 1 fully open when a shot leaves. The hull then snaps shut and
// springs once. A pure function of time: a reverse seek gives the same pose.
export function windup(plan,unit){
  // Live battles have no future firing order. Use the actual trigger and
  // a short damped release, never the setup duel's sample timeline.
  if(unit.livePose)return t=>{
    const age=t-unit.livePose.release
    return age>=0&&age<1.6?Math.exp(-5.1*age)*Math.cos(8.7*age):0
  }
  const launches=(unit.outgoing??[]).flatMap(salvo=>salvo.shots.map(shot=>shot.launch))
  return t=>{
    let open=0
    for(const launch of launches){
      const age=(t-launch)*plan.rate
      const pose=age<0?smooth(1+age/.92):Math.exp(-6.4*age)*Math.cos(13*age)
      if(Math.abs(pose)>Math.abs(open))open=pose
    }
    return open
  }
}

// Where a limb would still be: the course a moment ago in today's frame.
// x and y are the drift of a point one unit behind, upwards and sideways.
export function trailing(plan,unit){
  const path=unit.livePose??flightPath(plan,unit),now=new T.Vector3(),past=new T.Vector3(),tail=new T.Vector3()
  const turned=new T.Quaternion(),before=new T.Quaternion()
  return (t,out)=>{
    path.at(t,now,turned)
    path.at(t-.36/plan.rate,past,before)
    turned.invert()
    tail.set(-1,0,0).applyQuaternion(before).applyQuaternion(turned)
    past.sub(now).applyQuaternion(turned).multiplyScalar(.34)
    return out.set(tail.y+past.y,tail.z+past.z).clampLength(0,.85)
  }
}
