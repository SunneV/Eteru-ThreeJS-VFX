import {Color,Quaternion,Vector3} from 'three'
import {mulberry32} from '../core/rng.js'

// The field receives contacts in unbanked hull space. Anchor the impact
// to the actual six-sector ellipsoid, then let its existing wakes drift.
export function ramContact(actor,event,fx,sparks){
  const {group,radii,unit}=actor
  const p=new Vector3().subVectors(event.point,group.position)
  p.applyQuaternion(new Quaternion().copy(group.quaternion).invert())
  if(p.lengthSq()<1e-8)p.set(1,0,0)
  p.divide(radii).normalize().multiply(radii)
  const n=p.clone().divide(radii).divide(radii).normalize()
  const at=p.clone().applyQuaternion(group.quaternion).add(group.position)
  const sites={points:[p],normals:[n],count:1,delay:0}
  if(event.shield){
    const contact={...event,broken:event.breach}
    fx.collision(contact,sites)
    const carry=new Vector3(Math.cos(unit.heading)*unit.velocity,unit.climb,Math.sin(unit.heading)*unit.velocity)
    sparks.field({actor,seed:event.serial,point:p,size:event.magnitude,broken:event.breach,
      contact:event.time,split:1},group.position,group.quaternion,carry)
  }
  const origin=new Vector3().copy(event.point).addScaledVector(event.normal,-1)
  actor.impulse(event,origin,at)
  if(event.fault)sparks.fault(actor,event,sites)
}

// Entry flakes leave along the face normal. Only material at the far
// lip is entrained by the projectile. Both sprays share the battle pool.
export function mineralSpray(pool,seed,quality){
  const center=new Vector3(),d=new Vector3(),x=new Vector3(),y=new Vector3()
  const v=new Vector3(),burst=new Vector3(),drift=new Vector3()
  const tint=new Color(),hot=new Color(),cold=new Color()
  function spray(event,next,exit){
    const collision=event.type==='collision'
    const size=Math.max(.35,Math.min(1.7,(event.magnitude??1)*Math.sqrt(event.power??1)))
    const count=Math.ceil((exit?37:collision?26:event.broken?58:21)*size*(quality?.density??1))
    center.copy(exit?event.exit:event.point)
    const axis=exit?event.direction:event.normal
    if(!axis||!count)return
    d.copy(axis).normalize()
    x.set(0,1,0)
    if(Math.abs(d.y)>.93)x.set(1,0,0)
    x.cross(d).normalize()
    y.crossVectors(d,x)
    cold.set(event.weapon==='beam'?'#65d6ff':event.weapon==='ion'?'#ab74ff':'#ff6119').convertLinearToSRGB()
    hot.setRGB(1,.945,.785)
    for(let i=0;i<count;i++){
      const angle=next()*Math.PI*2
      const spread=(exit?.41:1.75)*next()
      const speed=(.24+next()**2)*size*(exit?11:5)
      const life=.22+next()*(exit?.62:.87)
      v.copy(d).addScaledVector(x,Math.cos(angle)*spread).addScaledVector(y,Math.sin(angle)*spread)
        .normalize().multiplyScalar(speed)
      burst.copy(v).multiplyScalar(1.3+next()*2)
      tint.copy(cold).lerp(hot,next()**2)
      const at=(exit?event.leaveAt:event.time)+next()*.039
      pool.add(center,at,v,life,burst,0,drift,0,tint,size*(.019+next()**3*.038))
    }
  }
  return event=>{
    const next=mulberry32(seed^Math.imul(event.serial,3769)^event.rock)
    spray(event,next,false)
    if(event.through&&event.exit)spray(event,next,true)
  }
}
