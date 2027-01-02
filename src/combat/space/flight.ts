import * as T from 'three'
import {smooth,stream} from '../math.js'
import {classes} from './classes.js'
import {poseOf} from './stance.js'
import {approach} from './sortie.js'
import {dodge} from './beltLane.js'

const {sin,cos,PI,exp,min,max,abs}=Math
const tau=2*PI
export const ignitionDelay=mass=>.102+.062*mass
const recoil=(age,k)=>age>0?smooth(age/.15)*(1-exp(-age*12))*exp(-age*k):0
// Integral of a smoothstep throttle. Velocity and acceleration meet the
// unpowered coast continuously at both ends of the ignition window.
function distance(age,ramp){
  if(age<=0)return 0
  if(age>=ramp)return age-ramp*.5
  const p=age/ramp
  return age*p*p*(1.-.5*p)
}
function recoilAt(t,entries,rate,key,fall){
  let sum=0
  for(const entry of entries)sum+=recoil((t-entry[key])*rate,fall)
  return sum/Math.max(1,Math.sqrt(entries.length))
}

// All sockets, impact anchors and exhaust histories sample this same path.
// A replay can seek before a jump or a lethal hit without leaving state.
const paths=new WeakMap()
export function flightPath(plan,unit){
  if(!paths.has(unit))paths.set(unit,buildPath(plan,unit))
  return paths.get(unit)
}

// Cameras, escorts and obstacle clearance query exactly the same trajectory
// without writing to a live hull or its exhaust history.
export function flightAt(plan,unit,time,position,quaternion?){
  return flightPath(plan,unit).at(time,position,quaternion)
}

function buildPath(plan,unit){
  const {config:c,rate}=plan
  const rand=stream(c.seed,(unit.left?42:70)+unit.index*519)
  const {mass,nose,radii}=classes[unit.key]
  const side=unit.left?1:-1,[x,y,z]=unit.home
  const tilt=rand()*.31-.155,phase=rand()*tau,altitude=rand()*.51-.255
  const force=c.force*.01/mass
  const pose=new T.Euler(0,0,0,'YXZ')
  const target=new T.Vector3(nose,0,0)
  const banking=poseOf(c)==='broadside',run=poseOf(c)==='wing'&&unit.left
  const last=unit.outgoing.at(-1)?.shots.at(-1)?.contact??plan.shots.at(-1).contact
  const bank=unit.index%2?-1:1
  const fighter=mass<=1
  const pass=approach(plan,unit)
  const targetLine=new T.Vector3(),forward=new T.Vector3()
  const slew=new T.Quaternion(),identity=new T.Quaternion()
  // Keep the momentum of a strafing pass. A fighter turns its fixed cannon
  // toward the selected hull shortly before firing, then banks back to course.
  function aimRun(t,p,q){
    let weight=0,target
    for(const order of unit.outgoing){
      const advance=(t-order.launch)*rate
      const tail=(t-order.shots.at(-1).launch)*rate
      const w=smooth((advance+1.23)/1.23)*(1-smooth((tail-.24)/1.06))
      if(w>weight){weight=w;target=plan.units[order.target]}
    }
    if(!weight)return 1
    targetLine.fromArray(target.home).sub(p).normalize()
    forward.set(1,0,0).applyQuaternion(q)
    const dot=forward.dot(targetLine)
    slew.setFromUnitVectors(forward,targetLine).slerp(identity,1.-weight*.81)
    q.premultiply(slew)
    return 1.-weight*.34*(1.-dot)
  }
  const belt=poseOf(c)==='belt',crossfire=poseOf(c)==='eclipse'
  const evade=poseOf(c)==='evasion'||unit.index>0&&fighter&&poseOf(c)==='line'
  const enter=c.entry==='warp'?22:c.entry==='rift'?5.4:2.8
  const mobility=min(1.13,(.78/mass)**.76)
  const stop=plan.entry?ignitionDelay(mass):0
  const ramp=.51+.245*mass
  const span=distance((plan.duration-unit.arrival)*rate-stop,ramp)
  function sample(t,p,q){
    const age=(t-unit.arrival)*rate
    const elapsed=age-stop,throttle=smooth(elapsed/ramp)
    const progress=distance(elapsed,ramp)/span,cycle=progress*tau
    const settle=smooth((plan.duration-t)*rate/.8)*force
    const impact=recoilAt(t,unit.shots,rate,'contact',1.75)*settle
    const wound=recoilAt(t,unit.damage,rate,'contact',1.53)*settle
    const shot=recoilAt(t,unit.salvos,rate,'launch',2.54)*settle
    const kick=impact*.58+shot*.47+wound*.87
    const jump=plan.entry?enter*smooth(-age/.45):0
    let surge=0
    if(pass){
      surge=pass(progress,p,pose)
    }else{
      const swing=poseOf(c)==='intercept'?sin(cycle-.62):0
      const flyby=run&&fighter?smooth(((t-last)*rate+.21)/1.67):0
      const arc=sin(flyby*PI*.85)
      const advance=mobility*(unit.left?.97:.66)*sin(cycle-.42)
      let jink=0
      if(evade)for(const volley of unit.incoming){
        const offset=(t-volley.contact)*rate+.21
        jink+=bank*(fighter?1.87:.81)*exp(-4.7*offset*offset)
      }
      const lift=belt?dodge(plan,unit,t):0
      const slope=belt?dodge(plan,unit,t+.14/rate)-dodge(plan,unit,t-.14/rate):0
      const rise=jink+bank*(arc*(7.1+radii[1])+swing*1.62)
      const across=-.71*jink+(unit.index? -bank:0)*flyby*4.28+3.46*swing
      const rush=flyby*(plan.separation+6.6)+.14*plan.separation*swing
      const glide=belt?min(4.2,plan.separation*.14)*sin(cycle*.5):0
      p.set(x+side*(advance+rush+glide),
        y+altitude+mobility*(.39*sin(cycle+phase)+.133*sin(2*cycle+phase))+rise+lift,
        z+mobility*(.72*cos(cycle+phase)+.24*sin(2*cycle+tilt))+.65*side+across)
      // Opposite banks reveal the carrier deck and the vertical hull in turn.
      if(crossfire){
        p.x+=side*min(plan.separation*.093,4.6)*(1.-cos(cycle))*.5
        p.y+=side*2.7*sin(cycle)
        p.z+=side*3.9*(1.-cos(cycle))
      }
      const turn=banking?(1.04+.17*sin(cycle))*smooth(elapsed/(.71+mass*.29)):0
      const roll=mobility*(-.19+.23*sin(cycle+phase)+tilt)+.36*jink+.37*swing+bank*arc*.76
      const yaw=(unit.left?0:PI)+.121*cos(cycle+phase)*mobility+.075*side+turn-.18*swing-.32*bank*flyby
      const pitch=mobility*(.096*cos(cycle+phase)+.06*tilt)+.24*bank*arc+.13*jink
      const bankAngle=crossfire?side*(.29-.156*cos(cycle*1.52)):0
      const aim=crossfire?.162*(1.-cos(cycle)):0
      pose.set(roll+.112*lift+bankAngle,yaw+aim,pitch+.145*slope,'YZX')
      surge=.62*arc+.22*abs(jink)+.11*abs(slope)
    }
    if(pass){
      targetLine.fromArray(plan.right[0].home).sub(p).normalize()
      p.addScaledVector(targetLine,-kick)
    }else{
      p.x-=side*kick
      p.z+=kick*.31
    }
    p.x-=side*jump
    p.y-=wound*.69
    pose.x+=.14*impact+.41*wound
    pose.y+=.1*wound
    pose.z+=.085*(impact+shot)-.145*wound
    q.setFromEuler(pose)
    if(plan.entry&&age<0)return 1.94*smooth(-age/.19)
    const cruise=.68+.24*mobility+.136*sin(cycle+phase)
    const gain=throttle*(cruise+surge+.37*(impact+shot)+.57*wound)
    return min(2,gain*(pass?aimRun(t,p,q):1))
  }
  // Continue the hidden target sockets along the wreck's centre of mass.
  // Salvos already in flight and the camera use the same inertial path as
  // the expanding fragments, including on a reverse seek.
  const drift=new T.Vector3()
  if(Number.isFinite(unit.destroyed)){
    const dt=.086,previous=new T.Vector3(),q=new T.Quaternion()
    sample(unit.destroyed-dt/rate,previous,q)
    sample(unit.destroyed,drift,q)
    drift.sub(previous).divideScalar(dt).clampLength(0,7)
  }
  const scratch=new T.Quaternion()
  function at(t,p,q=scratch){
    const drive=sample(Math.min(t,unit.destroyed),p,q)
    if(t>unit.destroyed)p.addScaledVector(drift,(t-unit.destroyed)*rate)
    return t>=unit.destroyed?0:drive
  }
  function fly(t,{group,thrust},socket){
    const drive=at(t,group.position,group.quaternion)
    socket.copy(target).applyQuaternion(group.quaternion).add(group.position)
    thrust?.(t,sample,drive,rate)
    return drive
  }
  fly.at=at
  fly.drift=drift
  return fly
}

// Intersect the actual muzzle-to-bow ray with the ellipsoid, then convert
// its unit-sphere normal by the inverse transpose of the nonuniform scale.
export function contactPoint(origin,bow,center,radii,point,normal){
  point.subVectors(origin,center).divide(radii)
  normal.subVectors(bow,origin).divide(radii)
  const a=normal.lengthSq(),b=point.dot(normal),c=point.lengthSq()-1
  const time=(-b-Math.sqrt(Math.max(0,b*b-a*c)))/a
  point.lerpVectors(origin,bow,time)
  normal.subVectors(point,center).divide(radii).divide(radii).normalize()
}
