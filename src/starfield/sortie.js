import * as T from 'three'
import {buildShip} from '../combat/space/ships.js'
import {classes} from '../combat/space/classes.js'
import {clamp} from './tactics.js'
import {createBatteries} from './batteries.js'

// A pair of banks launch in sequence, converge on a firing pass and
// circle back under the flight deck. All coordinates follow the carrier.
export function airGroup(parent,carrier,world){
  const {unit,group,radii}=carrier
  const style=classes[unit.key].style
  const key=style==='solar'?'heron':style==='living'?'lamprey':'kestrel'
  const start=new T.Vector3(),end=new T.Vector3(),offset=new T.Vector3()
  const duration=5.5
  function plane(i){
    const fighter=buildShip(parent,key,true)
    const factor=.45
    fighter.group.scale.setScalar(factor)
    for(const jet of fighter.jets)for(let k=0;k<4;k++)jet[k]*=factor
    const livePose={at:sample,release:-Infinity}
    const local={...carrier.plan.left[0],key,outgoing:[],damage:[],destroyed:Infinity,livePose}
    const rack=createBatteries(fighter.group,key,['torpedo'])
    const pulses={torpedo:0},target=new T.Vector3()
    let clock=0,bearing=0,departure=0,recall=Infinity,arrival=0
    const wear=fighter.coat(world,carrier.plan,local,[])
    const side=i%2?1:-1
    const axis=new T.Vector3(1,0,0),heading=new T.Vector3()
    const slope=new T.Quaternion(),bank=new T.Quaternion()
    const center=new T.Vector3(),tip=new T.Vector3()
    function arc(time,out){
      const u=clamp((time-departure)/duration,0,1),t=u*Math.PI
      const k=Math.sin(t)
      out.lerpVectors(start,end,.9*k*k)
      const reach=(.75+.11*i)*Math.sin(2*t)
      out.addScaledVector(offset,side*reach)
      out.y+=Math.sin(t*2)*(1.3+.32*i)+.35*i*k
      if(time<=recall)return
      // Peel off on the original heading, banking outward before the
      // shortened return. Both ends of the blend have zero slope.
      const r=clamp((time-recall)/(arrival-recall),0,1)
      out.lerp(start,r*r*(3-2*r))
      out.addScaledVector(offset,side*13*r*r*(1-r)*(1-r))
    }
    function sample(time,p,q){
      arc(time,p)
      arc(time+.003*duration,tip)
      const u=clamp((time-departure)/duration,0,1)
      heading.subVectors(tip,p).normalize()
      slope.setFromUnitVectors(axis,heading)
      bank.setFromAxisAngle(axis,side*1.03*Math.sin(u*6.28))
      q.copy(slope).multiply(bank)
    }
    function update(time,deadAt){
      departure=unit.wingTime+i*.105
      arrival=departure+duration
      recall=Infinity
      if(deadAt>departure&&deadAt<departure+duration*.5){
        recall=deadAt
        arrival=recall+1.36+1.18*Math.sin(Math.PI*(recall-departure)/duration)
      }
      const live=deadAt>departure&&time>=departure&&time<arrival
      fighter.thrust.mesh.visible=fighter.group.visible=live
      if(!live)return
      clock=time
      sample(time,center,fighter.group.quaternion)
      fighter.group.position.copy(center)
      fighter.group.worldToLocal(target.copy(end))
      bearing=Math.atan2(target.z,target.x)
      pulses.torpedo=Math.max(0,1-(time-livePose.release)*4.8)
      rack.update(bearing,pulses)
      fighter.power(time,1.08)
      fighter.thrust(time,sample,1.08)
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
    start.set(radii.x*.37,.39,0).applyQuaternion(group.quaternion).add(group.position)
    end.set(target.x,0,target.z)
    offset.subVectors(end,start)
    offset.set(-offset.z,0,offset.x).normalize().multiplyScalar(5.3)
    for(const fighter of fighters)fighter.update(t,target.deadAt??Infinity)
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
