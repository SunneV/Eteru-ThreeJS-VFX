import * as T from 'three'
import {stream} from '../math.js'
import {weaponProfile,weaponType} from '../../packs/space/catalog.js'
import {weaponOf} from './command.js'
import {classes} from './classes.js'
import {flightAt} from './flight.js'
import {beltSpeed,crossings,crestTime,dodgeHeight} from './beltLane.js'

const {min,max,sqrt}=Math
const fields=new WeakMap()
const radiusOf=unit=>max(...classes[unit.key].radii)
const drift={twin:.52,arc:2.06,prism:1.6,drill:.3,comet:1.66,rocket:2.05,swarm:2.34,
  void:.59,crescent:1.1,pulse:.14}
const travel=(plan,t)=>t*plan.rate*beltSpeed

// Ballistic projectiles leave the firing ship behind. Reserve their
// predicted arc from the launch pose to the future impact pose as well
// as the live aiming corridor. Travel is measured in the moving belt.
function reserveArc(plan,salvo,radii,width,add){
  const variant=weaponOf(salvo.weaponId).variant
  const type=weaponType(variant)
  if(type==='beam'||type==='lightning')return
  const profile=weaponProfile(variant)
  const missile=profile==='rocket'||profile==='swarm'
  const {origin,target}=salvo
  const from=new T.Vector3(),to=new T.Vector3(),head=new T.Vector3(),prev=head.clone()
  for(const shot of salvo.shots){
    flightAt(plan,plan.units[origin],shot.launch,from)
    flightAt(plan,plan.units[target],shot.contact,to)
    const steps=missile?12:6
    let last
    for(let i=0;i<=steps;i++){
      const v=i/steps,u=missile?.58*v+.42*v*v*v:v
      head.lerpVectors(from,to,u)
      head.z+=travel(plan,shot.launch+v*shot.flight)
      const reach=.8+radii[origin]*(1-u)+radii[target]*u+4*u*(1-u)*width
      if(i)add(prev,head,max(reach,last))
      prev.copy(head)
      last=reach
    }
  }
}

// Work in the translating belt frame. Reserve the swept hulls and entire
// muzzle-to-contact corridors before adding stones. This happens once per
// plan, independent of render quality, camera position and playback order.
function clearances(plan){
  const sections=[],points=plan.units.map(()=>new T.Vector3())
  const radii=plan.units.map(radiusOf)
  const steps=Math.ceil(plan.duration*plan.rate*11)
  const previous=points.map(()=>new T.Vector3())
  const add=(a,b,r,end=r,arc=0)=>{
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    sections.push({x:a.x,y:a.y,z:a.z,dx,dy,dz,r,slope:end-r,arc,inv:1/max(.0001,dx*dx+dy*dy+dz*dz)})
  }
  const envelopes=plan.batteries.map(salvo=>{
    const profile=weaponProfile(weaponOf(salvo.weaponId).variant)
    const pressure=plan.config.response==='raise'?1.65:plan.config.response==='impact'?1.43:1
    return (drift[profile]??0)*1.13*(.82+.0018*plan.config.force)*sqrt(pressure)
  })
  for(let i=0;i<=steps;i++){
    const t=i*plan.duration/steps
    for(const unit of plan.units){
      const p=points[unit.id],last=previous[unit.id]
      flightAt(plan,unit,t,p)
      p.z+=travel(plan,t)
      if(i&&t>=unit.arrival-.38/plan.rate&&t<=unit.destroyed+.53/plan.rate)add(last,p,radii[unit.id]+.34)
      last.copy(p)
    }
    for(const salvo of plan.batteries){
      const {origin,target,launch,shots}=salvo
      if(t<launch-.14/plan.rate||t>shots.at(-1).contact+.34/plan.rate)continue
      // Both endpoints can be anywhere on their rotating ellipsoids. Add
      // room for the lateral sweep of a dispersed missile or a prism beam.
      add(points[origin],points[target],radii[origin]+.8,radii[target]+.8,envelopes[salvo.id])
    }
  }
  for(const s of plan.batteries)reserveArc(plan,s,radii,envelopes[s.id],add)
  return sections
}

function free(segments,x,y,z,radius){
  for(const s of segments){
    const dx=x-s.x,dy=y-s.y,dz=z-s.z
    const u=max(0,min(1,(dx*s.dx+dy*s.dy+dz*s.dz)*s.inv))
    const gap=(dx-u*s.dx)**2+(dy-u*s.dy)**2+(dz-u*s.dz)**2
    const guard=radius+s.r+s.slope*u+s.arc*4*u*(1-u)
    if(gap<guard*guard)return false
  }
  return true
}

function populate(plan){
  const rand=stream(plan.config.seed,195)
  const segments=clearances(plan),rocks=[]
  const count=218
  const room=(x,y,z,r)=>{
    for(const other of rocks){
      if((x-other.x)**2+(y-other.y)**2+(z-other.z)**2<(r+other.radius+.32)**2)return false
    }
    return free(segments,x,y,z,r)
  }
  const add=(x,y,z,radius,marker=-1)=>rocks.push({x,y,z,radius,marker,spin:rand(),phase:rand(),hue:rand()})
  const p=new T.Vector3()
  for(const unit of plan.units){
    for(let i=0;i<crossings.length;i++){
      const t=plan.entry+crestTime(unit,i)*(plan.duration-plan.entry)
      flightAt(plan,unit,t,p)
      p.y-=dodgeHeight(unit,i)
      p.z+=travel(plan,t)
      // Bias toward the outside of a wing. Even with the largest offset
      // the stone still crosses the path the pilot would take without a bank.
      const rise=Math.sign(dodgeHeight(unit,i)),side=unit.left?-1:1
      candidate:for(const size of [2.41,1.66,1.03]){
        for(const [x,y,z] of [[0,0,0],[.9,.8,0],[1.55,1.37,0],[2.48,1.55,0],[3.3,.82,0],
          [1.71,1.42,-1.37],[2.31,.84,1.81],[1.4,1.19,-2.61],[3.41,1.62,1.84],[2.6,.64,-2.41]]){
          const a=p.x+x*side,b=p.y-y*rise
          if(x*x+y*y+z*z>(radiusOf(unit)+size)**2||!room(a,b,p.z+z,size))continue
          add(a,b,p.z+z,size,unit.id)
          break candidate
        }
      }
    }
  }
  const reach=plan.separation*.5+14,span=travel(plan,plan.duration)+64
  for(let i=0;i<count*3&&rocks.length<count;i++){
    const x=(rand()*2-1)*reach
    const y=2+.21*x+(rand()*2-1)*19
    const z=rand()*span-37
    const center=max(0,1.-Math.abs(y-2)/11)
    const r=.21+rand()**3*(2.63-1.68*center)
    if(room(x,y,z,r))add(x,y,z,r)
  }
  return rocks
}

export function beltLayout(plan){
  if(plan.config.tactic!=='belt')return null
  if(!fields.has(plan))fields.set(plan,populate(plan))
  return fields.get(plan)
}

export function avoidBelt(plan,t,out,padding=1.3){
  const rocks=beltLayout(plan)
  if(!rocks)return out
  const shift=travel(plan,t)
  for(const rock of rocks){
    const size=rock.radius+padding,range=size+1.6
    const dz=out.z+shift-rock.z
    if(dz>range||dz< -range)continue
    const dx=out.x-rock.x,dy=out.y-rock.y
    const d2=dx*dx+dy*dy+dz*dz
    if(d2>=range*range)continue
    const d=sqrt(max(d2,1e-8))
    // Smoothly acquire clearance before touching the guard radius.
    const extra=max(0,range-d)
    const push=(d<size-1.6?size-d:extra*extra/6.4)/d
    if(d2<1e-8)out.y+=size
    else{out.x+=dx*push;out.y+=dy*push;out.z+=dz*push}
  }
  return out
}
