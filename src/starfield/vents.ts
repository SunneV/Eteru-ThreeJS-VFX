import {Color,Vector3} from 'three'
import {mulberry32} from '../core/rng.js'
import {moduleTime} from './damage.js'

// Each fault vents from the plate it damaged. A repair stops further
// leaks immediately. Already ejected fragments coast and cool as usual.
export function vents(pool,seed,quality){
  const active=[]
  const spot=new Vector3(),n=new Vector3(),carry=new Vector3(),out=new Vector3()
  const push=new Vector3(),color=new Color()
  function open(actor,event,sites){
    if(!event.fault||!sites)return
    const {serial,time,fault}=event
    const old=active.find(item=>item.actor===actor&&item.fault===fault)
    const vent=old??{actor,fault,point:new Vector3(),normal:new Vector3()}
    vent.point.copy(sites.points[0])
    vent.normal.copy(sites.normals[0])
    vent.next=time+.32
    vent.rand=mulberry32(seed^Math.imul(serial,157123))
    if(!old)active.push(vent)
  }
  function emit(vent,time,remaining){
    const {actor,point,normal,rand,fault}=vent
    const {unit,group}=actor
    const repairing=unit.repair?.live&&unit.repair.focus===fault
    spot.copy(point).applyQuaternion(group.quaternion).add(group.position)
    n.copy(normal).applyQuaternion(group.quaternion).normalize()
    carry.set(unit.velocity*Math.cos(unit.heading),unit.climb??0,unit.velocity*Math.sin(unit.heading))
    const heat=Math.min(1,remaining*.52)
    const count=Math.ceil((3+rand()*8)*(quality?.density??1)*heat)
    for(let i=0;i<count;i++){
      const glow=rand(),speed=.43+2.7*rand()
      out.set(rand()-.5,rand()-.5,rand()-.5).addScaledVector(n,.94).multiplyScalar(speed)
      push.copy(out).multiplyScalar(.82)
      if(repairing)color.setRGB(.4,.6+.35*glow,1)
      else color.setRGB(1,.21+.52*glow,.084)
      pool.add(spot,time,out,.26+rand()*.63,push,0,carry,0,color,(.02+.056*glow)*heat)
    }
    vent.next=time+.118+.27*rand()
  }
  function update(time){
    for(let i=active.length-1;i>=0;i--){
      const vent=active[i],{unit}=vent.actor
      const remaining=moduleTime(unit,vent.fault)
      if(unit.hp<=0||!remaining)active.splice(i,1)
      else if(time>=vent.next)emit(vent,time,remaining)
    }
  }
  return {open,update}
}
