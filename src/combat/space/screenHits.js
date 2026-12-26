import * as T from 'three'
import {fieldOf} from './plan.js'
import {smooth} from '../math.js'

const {min,max,sin,cos,sqrt,PI}=Math
const vec=()=>new T.Vector3()

// Reserve strips only for simultaneous rounds, including the fading ends
// of their impacts. Each hit uses one curved ring and a handful of sparks.
export function screenHits(orders,rate,compact){
  const ring=compact?10:17,sparks=compact?5:8
  const events=orders.map(event=>{
    const tint=event.outcome==='shield'?new T.Color(fieldOf(event.target.unit.fieldId).colors[1]):null
    const flight=(event.contact-event.launch)*rate
    const speed=event.to.distanceTo(event.from)/flight
    const tail=event.outcome==='miss'?min(.46,13/speed):.41
    return {...event,tint,until:event.contact+tail/rate}
  }).sort((a,b)=>a.launch-b.launch)
  const stops=events.map(e=>e.until).sort((a,b)=>a-b)
  let peak=0,ended=0
  for(const [index,event] of events.entries()){
    while(stops[ended]<event.launch)ended++
    peak=max(peak,index+1-ended)
  }
  const pos=vec(),tip=vec(),tail=vec(),point=vec(),normal=vec(),x=vec(),y=vec(),direction=vec()
  const rotation=new T.Quaternion()
  function anchor(shot,t){
    const {pilot,local,target}=shot
    if(shot.outcome==='fighter')pilot.sample(t,pos,rotation)
    else{
      if(t>=target.unit.destroyed)return false
      rotation.copy(target.group.quaternion)
      pos.copy(target.group.position)
    }
    point.copy(local).applyQuaternion(rotation).add(pos)
    normal.copy(shot.normal)
    x.set(0,1,0)
    if(Math.abs(normal.y)>.93)x.set(1,0,0)
    x.cross(normal).normalize()
    y.crossVectors(normal,x)
    return true
  }
  const bands=compact?3:4,sections=compact?9:14
  const cells=Array.from({length:2*(sections+1)},vec)
  // Idle fields sleep between capital salvos. A short patch in the field's
  // own palette still catches each fighter round on the actual ellipsoid.
  function patch(shot,u,face){
    const {target,local,tint}=shot
    const radius=(.39+.74*sqrt(u))*min(3.21,.95*min(...target.radii))
    for(let i=0;i<=bands;i++){
      const row=(i%2)*(sections+1),prev=((i+1)%2)*(sections+1)
      for(let j=0;j<=sections;j++){
        const a=2*PI*j/sections,f=i/bands
        const current=cells[row+j]
        current.copy(local).addScaledVector(x,cos(a)*f*radius).addScaledVector(y,sin(a)*f*radius)
        current.divide(target.radii).setLength(1.004).multiply(target.radii).applyQuaternion(rotation).add(pos)
        if(i&&j)face(cells[prev+j-1],cells[prev+j],cells[row+j-1],current,
          (i-1)/bands,f,j/sections,tint,u)
      }
    }
  }
  function contact(shot,t,age,sign,line,face){
    if(!anchor(shot,t))return
    const {local,target,outcome,pilot}=shot
    const field=outcome==='shield'
    const size=outcome==='fighter'?.68:1
    const u=age/.41,fade=(1-u)**2
    if(field){
      patch(shot,u,face)
      const radius=.061+1.56*sqrt(u)
      for(let j=0;j<=ring;j++){
        const angle=2*PI*j/ring
        tip.copy(local).addScaledVector(x,cos(angle)*radius).addScaledVector(y,sin(angle)*radius)
        tip.divide(target.radii).setLength(1.007).multiply(target.radii).applyQuaternion(rotation).add(pos)
        if(j)line(tip,tail,.109-.056*u,-sign*1.41*fade,.16,.16)
        tail.copy(tip)
      }
    }
    const hot=field?sign:1
    const power=field?1.56:2.81
    for(let i=0;i<sparks;i++){
      const a=i*(2*PI/sparks)+pilot.index+sin(i+pilot.launch)*.32
      const length=(1.34+.55*sin(11*a))*size
      direction.copy(x).multiplyScalar(cos(a)).addScaledVector(y,sin(a))
      direction.addScaledVector(normal,field?.29:.68+.56*cos(a*3)).applyQuaternion(rotation)
      tip.copy(point).addScaledVector(direction,(.162+u*(1.9-u))*length)
      tail.copy(point).addScaledVector(direction,max(0,u*(1.9-u)-.21)*length)
      line(tip,tail,(.115-.043*u)*size,hot*power*fade)
    }
    if(age<.12){
      const flash=.47*size*(1-age/.12)
      for(const axis of [x,y]){
        direction.copy(axis).applyQuaternion(rotation)
        tip.copy(point).addScaledVector(direction,flash)
        tail.copy(point).addScaledVector(direction,-flash)
        line(tip,tail,-.42*size,hot*2.7*fade,.061,.061)
      }
    }
  }
  function draw(t,line,face){
    for(const shot of events){
      if(t<shot.launch)break
      if(t>shot.until)continue
      const {from,to,launch,contact:time,outcome,until}=shot
      const sign=shot.left?-1:1,miss=outcome==='miss'
      if(t>time&&!miss){
        contact(shot,t,(t-time)*rate,sign,line,face)
        continue
      }
      const u=(t-launch)/(time-launch)
      const fade=miss?1-smooth((t-time)/(until-time)):1
      const extent=shot.cover?2.36:1.76
      const width=shot.cover?.208:.152
      tip.lerpVectors(from,to,u)
      tail.lerpVectors(from,to,max(0,u-extent/from.distanceTo(to)))
      line(tip,tail,-width,sign*fade*(shot.cover?2.77:2.16))
    }
  }
  return {capacity:peak*(ring+sparks+2+bands*sections),draw}
}
