import * as T from 'three'
import {buildShip} from '../combat/space/ships.js'
import {fighterClass,fighterScale,launchDeck,sortieArc,sortieDuration,sortieOffset} from './discharge.js'
import {clamp} from './tactics.js'
import {createBatteries} from './batteries.js'
import {wake} from './shipMotion.js'

// A pair of banks launch in sequence, converge on a firing pass and
// circle back under the flight deck. All coordinates follow the carrier.
export function airGroup(parent,carrier,world){
  const {unit,group,radii}=carrier
  const key=fighterClass(unit.key)
  const start=new T.Vector3(),end=new T.Vector3(),offset=new T.Vector3()
  const duration=sortieDuration
  function plane(i){
    const fighter=buildShip(parent,key,true)
    const factor=fighterScale
    fighter.group.scale.setScalar(factor)
    for(const jet of fighter.jets)for(let k=0;k<4;k++)jet[k]*=factor
    const trail=wake(fighter.group,48)
    const livePose={at:trail.at,release:-Infinity}
    const local={...carrier.plan.left[0],key,outgoing:[],damage:[],destroyed:Infinity,livePose}
    const rack=createBatteries(fighter.group,key,['torpedo'])
    const pulses={torpedo:0},target=new T.Vector3()
    let clock=-Infinity,bearing=0,departure=0,recall=Infinity,arrival=0,clearance=0
    const wear=fighter.coat(world,carrier.plan,local,[])
    const side=i%2?1:-1
    const attitude=new T.Euler(0,0,0,'YZX'),course=new T.Quaternion()
    const tail=new T.Vector3(),nose=new T.Vector3()
    function arc(time,out){
      sortieArc(out,i,time-departure,start,end,offset)
      // Split above and below the target after weapons release. Leave
      // the tactical firing point and the return to the deck unchanged.
      const u=(time-departure)/duration
      if(u>.34&&u<.72){
        const pass=T.MathUtils.smoothstep(u,.34,.5)*(1-T.MathUtils.smoothstep(u,.5,.72))
        out.y+=clearance*pass
      }
      if(time<=recall)return
      // Peel off on the original heading, banking outward before the
      // shortened return. Both ends of the blend have zero slope.
      const r=clamp((time-recall)/(arrival-recall),0,1)
      out.lerp(start,r*r*(3-2*r))
      out.addScaledVector(offset,side*13*r*r*(1-r)*(1-r))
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
    function update(time,foe){
      const deadAt=foe.deadAt??Infinity
      const launch=unit.wingTime+i*.105
      if(departure!==launch||time<clock){
        trail.clear()
        clock=-Infinity
        livePose.release=-Infinity
      }
      departure=launch
      arrival=departure+duration
      recall=Infinity
      if(deadAt>departure&&deadAt<departure+duration*.5){
        recall=deadAt
        arrival=recall+1.36+1.18*Math.sin(Math.PI*(recall-departure)/duration)
      }
      const live=deadAt>departure&&time>=departure&&time<arrival
      fighter.thrust.mesh.visible=fighter.group.visible=live
      if(!live)return
      const u=(time-departure)/duration
      const airborne=T.MathUtils.smoothstep(time-departure,0,.24)*T.MathUtils.smoothstep(arrival-time,0,.35)
      clearance=(foe.y??0)-side*((foe.rise??2)+.92+.55*i)-.35*i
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
      fighter.power(time,power)
      fighter.thrust(time,trail.at,power)
      wear(time)
    }
    function muzzle(out,fire){
      if(!fighter.group.visible)return null
      if(fire){
        livePose.release=clock
        pulses.torpedo=1
        rack.update(bearing,pulses)
        wear(clock)
      }
      return rack.muzzle('torpedo',bearing,out)
    }
    return {...fighter,update,muzzle}
  }
  const fighters=Array.from({length:unit.spec.wings},(_,i)=>plane(i))
  function update(t,target){
    start.set(launchDeck(radii.x),.39,0).applyQuaternion(group.quaternion).add(group.position)
    end.set(target.x,0,target.z)
    sortieOffset(start,end,offset)
    for(const fighter of fighters)fighter.update(t,target)
  }
  function hide(){
    for(const fighter of fighters)fighter.group.visible=fighter.thrust.mesh.visible=false
  }
  // A staggered salvo travels down the formation in launch order.
  function muzzle(i,out,fire=false){
    return fighters[i%fighters.length].muzzle(out,fire)
  }
  return {fighters,update,hide,muzzle}
}
