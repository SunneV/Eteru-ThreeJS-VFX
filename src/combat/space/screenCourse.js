import * as T from 'three'
import {sat,smooth} from '../math.js'
import {avoidBelt} from './asteroids.js'

const {min,max,ceil,abs}=Math
const vec=()=>new T.Vector3()

// Sample the moving clearance volumes once. The result is discarded as
// soon as the last path has been baked. No actor is moved to plan a pass.
export function traffic(plan,actors){
  const frames=ceil(plan.duration*plan.rate*16)
  return actors.map(({unit,radii,flight})=>{
    const radius=radii.clone().addScalar(.89)
    const limit=1.21*max(...radius)**2
    const keys=Array.from({length:frames+1},(_,i)=>{
      const p=vec(),q=new T.Quaternion()
      flight.at(plan.duration*i/frames,p,q)
      return {p,q}
    })
    return {unit,radius,keys,limit}
  })
}

// Move a whole section of the flight path away from the closest approach.
// Pushing individual points radially would produce a cusp on a head-on pass.
function sidestep(points,i,width,direction){
  const lo=max(1,i-width),hi=min(points.length-1,i+width)
  for(let j=lo;j<=hi;j++){
    const fall=1-((j-i)/width)**2
    points[j].addScaledVector(direction,fall*fall*min(1,j/3))
  }
}

function separate(plan,points,pilot,volumes,others,exit){
  const {launch,carrier}=pilot
  const n=points.length-1,dt=(plan.duration-launch)/n
  const p=vec(),v=vec(),q=new T.Quaternion(),offset=vec()
  const run=max(5,ceil(.44/(dt*plan.rate)))
  function capitals(){
    for(const {unit,keys,limit,radius} of volumes){
      let nearest=1,slot=-1
      const owner=carrier===unit.id
      for(let i=1;i<=n;i++){
        const t=launch+dt*i
        if(t<unit.arrival||owner&&i<=exit)continue
        const u=(keys.length-1)*min(1,t/plan.duration),k=min(keys.length-2,Math.floor(u))
        const a=keys[k],b=keys[k+1]
        p.lerpVectors(a.p,b.p,u-k)
        if(points[i].distanceToSquared(p)<limit){
          q.slerpQuaternions(a.q,b.q,u-k)
          v.subVectors(points[i],p).applyQuaternion(q.invert()).divide(radius)
          const d=v.length()
          if(d<nearest){
            slot=i
            nearest=d
            if(d<.001)v.set(0,0,pilot.lane)
            offset.copy(v).normalize().multiplyScalar(1.09-d).multiply(radius).applyQuaternion(q.invert())
          }
          if(d<1&&i<n)continue
        }
        if(slot>=0){
          sidestep(points,slot,run+ceil(2*offset.length()),offset)
          slot=-1
          nearest=1
        }
      }
    }
  }
  capitals()
  const before=vec(),difference=vec(),nearest=vec(),closest=vec()
  const neighbors=new Set()
  function escorts(traffic){
    for(const other of traffic){
      const gap=.692*(pilot.scale+other.scale)
      let depth=gap,slot=-1
      const start=max(0,ceil((other.launch-launch)/dt))
      other.sample(launch+start*dt,p)
      before.subVectors(points[start],p)
      for(let i=start+1;i<=n;i++){
        other.sample(launch+dt*i,p)
        v.subVectors(points[i],p)
        difference.subVectors(v,before)
        const u=sat(-before.dot(difference)/max(1e-8,difference.lengthSq()))
        nearest.copy(before).addScaledVector(difference,u)
        const d=nearest.length()
        if(d<1.6*gap)neighbors.add(other)
        if(d<depth){
          depth=d
          slot=i
          closest.copy(nearest)
        }
        if(slot>=0&&(d>=gap||i===n)){
          if(depth<1e-5)closest.set(0,0,pilot.lane)
          sidestep(points,slot,run+2,closest.setLength(1.13*gap-depth))
          slot=-1
          depth=gap
        }
        before.copy(v)
      }
    }
  }
  escorts(others)
  capitals()
  escorts(others)
  capitals()
  if(neighbors.size){
    escorts(neighbors)
    capitals()
  }
  if(plan.config.tactic==='belt')points.forEach((v,i)=>avoidBelt(plan,launch+i*dt,v,1.3))
}


// Ease the joins between independent manoeuvres. A waypoint at an abrupt
// reversal supplies a lateral turning radius rather than a full stop.
function round(path,lane){
  const result=[path[0]]
  for(let i=1;i<path.length-1;i++){
    const p=path[i],a=path[i-1].clone().sub(p),b=path[i+1].clone().sub(p)
    const length=min(a.length(),b.length())
    const turn=a.normalize().dot(b.normalize())
    const radius=min(.445*length,4.82)
    if(turn<-.84){
      result.push(p)
      continue
    }
    const before=p.clone().addScaledVector(a,radius),after=p.clone().addScaledVector(b,radius)
    if(turn>.62){
      const offset=b.clone().sub(a)
      if(offset.lengthSq()<.05)offset.set(0,lane,1).cross(a)
      offset.setLength(min(2.1,1.3*length)*(turn-.62)*2.8)
      before.sub(offset)
      after.add(offset)
    }
    result.push(before,after)
  }
  result.push(path.at(-1))
  return result
}

// Transport the local port/starboard axis through steep climbs, then bleed
// off roll gradually. This avoids an instantaneous flip at the top of a loop.
export function bakeCourse(plan,pilot,volumes,others,path){
  const {launch,lane,roll}=pilot,span=plan.duration-launch
  const curve=new T.CatmullRomCurve3(round(path,lane))
  curve.arcLengthDivisions=384
  const distance=curve.getLength()
  const n=ceil(max(124,distance*1.04,span*plan.rate*16))
  const run=min(.09,.46/(span*plan.rate))
  const start=min(.84,max(.42,6.8*span*plan.rate/distance)),ramp=.5*(1-start)
  const points=Array.from({length:n+1},(_,i)=>{
    const u=i/n
    // A cold catapult pushes the craft off the deck before engine ignition.
    const d=u<run?u*(start+ramp*u/run):u-ramp*run
    return curve.getPointAt(d/(1-ramp*run))
  })
  const width=max(2,ceil(1.8*n/distance))
  const original=points.map(p=>p.clone())
  for(let i=1;i<n;i++){
    const p=points[i].set(0,0,0)
    const w=min(width,i,n-i)
    for(let j=-w;j<=w;j++)p.addScaledVector(original[i+j],w+1-abs(j))
    p.multiplyScalar(1/(w+1)**2)
  }
  const rail=path[0].distanceTo(path[2])+1.15
  const exit=ceil(n*min(.24,rail/distance+ramp*run))
  separate(plan,points,pilot,volumes,others,exit)
  const line=new T.CatmullRomCurve3(points,false,'catmullrom')
  const tangents=points.map((_,i)=>vec().subVectors(points[min(n,i+1)],points[max(0,i-1)]).normalize())
  const sides=[],bank=[],side=vec(),level=vec(),lean=vec()
  const reach=ceil(.22*n/(span*plan.rate))
  for(let i=0;i<=n;i++){
    const f=tangents[i]
    level.set(-f.z,0,f.x)
    const flat=level.length()
    level.normalize()
    if(i===0)side.copy(level)
    side.addScaledVector(f,-side.dot(f)).normalize()
    if(flat>.2)side.lerp(level,min(.18,1.9*flat*span*plan.rate/n)).normalize()
    sides.push(side.clone())
    lean.subVectors(tangents[min(n,i+reach)],tangents[max(0,i-reach)])
    bank.push(Math.tanh(lean.dot(side)*2.12)*1.06)
  }
  const a=vec(),b=vec(),forward=vec(),up=vec()
  const frame=new T.Matrix4(),axis=new T.Vector3(1,0,0),twist=new T.Quaternion()
  const delta=.008/(span*plan.rate)
  pilot.sample=(t,out,orientation)=>{
    const u=sat((t-launch)/span)
    line.getPoint(u,out)
    if(!orientation)return
    line.getPoint(min(1,u+delta),a)
    line.getPoint(max(0,u-delta),b)
    forward.subVectors(a,b).normalize()
    const f=u*n,i=min(n-1,Math.floor(f)),mix=f-i
    side.lerpVectors(sides[i],sides[i+1],mix)
    up.crossVectors(side,forward).normalize()
    side.crossVectors(forward,up)
    const turn=(bank[i]+mix*(bank[i+1]-bank[i]))*smooth(u*12)
    const rollOver=roll?lane*2*Math.PI*smooth((u-.17)/.155):0
    orientation.setFromRotationMatrix(frame.makeBasis(forward,up,side))
    orientation.multiply(twist.setFromAxisAngle(axis,turn+rollOver))
  }
  pilot.throttle=t=>{
    const f=sat((t-launch)/span)*n,i=min(n-1,Math.floor(f))
    const turn=abs(bank[i]+(f-i)*(bank[i+1]-bank[i]))
    return smooth(((t-launch)*plan.rate-.095)/.39)*(.78+.18*turn+.09*Math.sin(f*.14+pilot.index))
  }
}
