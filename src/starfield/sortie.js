import * as T from 'three'
import {buildShip} from '../combat/space/ships.js'
import {fighterClass,fighterScale} from './discharge.js'
import {launchDelay,returnTime,sortieArc,sortieDuration,sortieOffset} from './sortiePath.js'
import {createBatteries} from './batteries.js'
import {wake} from './shipMotion.js'
import {wingInstances} from './wingInstances.js'

// A pair of banks launch in sequence, converge on a firing pass and
// circle back under the flight deck. All coordinates follow the carrier.
export function airGroup(parent,carrier,world,compact=false){
  const {unit,group}=carrier
  const key=fighterClass(unit.key)
  const batch=compact||unit.spec.wings>3?wingInstances(parent,key,unit.spec.wings):null
  const end=new T.Vector3()
  const bays=unit.hangar.bays.map(({local})=>({local,start:new T.Vector3(),rail:new T.Vector3(),offset:new T.Vector3()}))
  const duration=sortieDuration
  function plane(i){
    const fighter=batch?batch.plane():buildShip(parent,key,true)
    const factor=fighterScale
    fighter.group.scale.setScalar(factor)
    for(const jet of fighter.jets)for(let k=0;k<4;k++)jet[k]*=factor
    const trail=wake(fighter.group,48)
    const livePose={at:trail.at,release:-Infinity}
    const local={...carrier.plan.left[0],key,outgoing:[],damage:[],destroyed:Infinity,livePose}
    const rack=createBatteries(fighter.group,key,['torpedo'])
    const pulses={torpedo:0},target=new T.Vector3()
    let clock=-Infinity,bearing=0,departure=0,arrival=0,foe
    const wear=fighter.coat?.(world,carrier.plan,local,[])
    const side=i%2?1:-1
    const attitude=new T.Euler(0,0,0,'YZX'),course=new T.Quaternion()
    const tail=new T.Vector3(),nose=new T.Vector3()
    function arc(time,out){
      sortieArc(out,i,time,bays[i%2],end,foe,departure,arrival)
    }
    function orient(time,u,airborne){
      // A world-up reference avoids the half-turn singularity of a
      // shortest-arc rotation when a returning fighter faces -X.
      arc(Math.max(departure,time-.016),tail)
      arc(Math.min(arrival,time+.016),nose)
      nose.sub(tail)
      const yaw=-Math.atan2(nose.z,nose.x)
      const pitch=Math.atan2(nose.y,Math.hypot(nose.x,nose.z))
      const bank=-side*airborne*(.35+.68*Math.cos(u*2*Math.PI)**4)
      course.setFromEuler(attitude.set(bank,yaw,pitch))
      // On an emergency recall the path can double back in place.
      // Let the nose catch up instead of flipping the hull in one frame.
      if(clock>=departure&&time>=clock)fighter.group.quaternion.rotateTowards(course,9*(time-clock))
      else fighter.group.quaternion.copy(course)
    }
    function update(time,assignment){
      foe=assignment
      const state=unit.hangar.planes[i]
      const launch=unit.wingTime+launchDelay(i)
      if(departure!==launch||time<clock){
        trail.clear()
        clock=-Infinity
        livePose.release=-Infinity
      }
      departure=launch
      arrival=returnTime(departure,foe.deadAt)
      const live=state.hp>0&&state.readyAt<=unit.wingTime&&time>=departure&&time<arrival
      fighter.thrust.mesh.visible=fighter.group.visible=live
      if(!live)return
      const u=(time-departure)/duration
      const airborne=T.MathUtils.smoothstep(time-departure,0,.24)*T.MathUtils.smoothstep(arrival-time,0,.35)
      arc(time,fighter.group.position)
      orient(time,u,airborne)
      trail.save(time)
      clock=time
      fighter.group.worldToLocal(target.copy(end))
      bearing=Math.atan2(target.z,target.x)
      pulses.torpedo=Math.max(0,1-(time-livePose.release)*4.8)
      rack.update(bearing,pulses)
      const boost=1.12-.43*T.MathUtils.smoothstep(u,.33,.5)*(1-T.MathUtils.smoothstep(u,.52,.7))
      const power=boost*airborne
      fighter.power?.(time,power)
      fighter.thrust(time,trail.at,power)
      wear?.(time)
    }
    function muzzle(out,fire){
      if(!fighter.group.visible)return null
      if(fire){
        livePose.release=clock
        pulses.torpedo=1
        rack.update(bearing,pulses)
        wear?.(clock)
      }
      return rack.muzzle('torpedo',bearing,out)
    }
    return {...fighter,update,muzzle}
  }
  const fighters=Array.from({length:unit.spec.wings},(_,i)=>plane(i))
  const draw=batch?.bind(fighters)
  function update(t,target){
    end.set(target.x,target.y??0,target.z)
    for(const {local,start,rail,offset} of bays){
      start.copy(local).applyQuaternion(group.quaternion).add(group.position)
      rail.set(local.speed,0,0).applyQuaternion(group.quaternion)
      sortieOffset(start,end,offset)
    }
    for(const fighter of fighters)fighter.update(t,target)
    draw?.()
  }
  function hide(){
    for(const fighter of fighters)fighter.group.visible=fighter.thrust.mesh.visible=false
    draw?.()
  }
  // A staggered salvo travels down the formation in launch order.
  function muzzle(i,out,fire=false){
    return fighters[i%fighters.length].muzzle(out,fire)
  }
  return {fighters,update,hide,muzzle}
}
