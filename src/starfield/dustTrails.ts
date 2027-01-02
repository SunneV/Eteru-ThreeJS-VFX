import * as T from 'three'
import {samplePassage,transmitted} from './rockPath.js'
import {weaponProfile,weaponType} from '../packs/space/catalog.js'

const {sin,cos,min,max}=Math
const {smoothstep,clamp}=T.MathUtils
export const lampCount=4

// Sample the centreline of the leading payload from the live rack and
// intercept uniforms. Match the cold ejection and motor curve in launch.js.
// Braided laser filaments share one broad light along their common axis.
export function sampleTrail(out,group,u,profile,slot,time){
  if(time<0&&u.routed?.value){
    return samplePassage(out,u,slot,time).multiplyScalar(group.scale.x).add(group.position)
  }
  const q=clamp(1+time/u.travel.value,0,1)
  const missile=profile==='rocket'||profile==='swarm'
  const arc=u.departure?.value
  let t=arc?q*(1-(missile?.22:.54)*(1-q)):q
  if(missile)t*=.58+.42*t*t
  out.lerpVectors(u.releases.value[slot],u.intercepts.value[slot],t)
  if(time>0)out.lerp(u.salvoSites.value[slot],smoothstep(time,0,.072))
  const phase=u.phaseShift.value+slot*2*Math.PI/u.count.value
  const amplitude=u.spread.value*u.unitSize.value*sin(t*Math.PI)
  let x=0,y=0
  const cartridge=u.cartridge?.value
  if(cartridge?.x&&profile==='pulse'){
    const a=slot*2.4+u.phaseShift.value
    const width=(.32+.39*max(0,-cartridge.z))*(1-.52*t)
    x=cos(a)*width
    y=sin(a)*width
  }else if(cartridge?.x&&profile==='comet'){
    if(cartridge.x<1.5){
      const fan=slot-2
      x=.47*fan*cos(u.phaseShift.value)
      y=.81*fan
    }else{
      const width=.91+.25*sin(2*phase)
      x=cos(phase+t*5.2)*width
      y=sin(phase+t*5.2)*width
    }
  }else if(cartridge?.x&&profile==='swarm'){
    const a=phase+t*3.7+.51*cos(phase+5*t)
    const width=1.12+.27*sin(phase)
    x=cos(a)*width
    y=sin(a)*width+.34*(1-t)
  }else if(cartridge?.x&&profile==='rocket'){
    x=.38*sin(phase+t*5.6)
    y=.82-.36*t
  }else if(profile==='rocket'){
    x=.84*sin(phase*.84+t*2.4)
    y=1.85-.34*t
  }else if(profile==='comet'||profile==='swarm'){
    const swarm=profile==='swarm'
    const angle=phase+(swarm?.5*cos(t*5+phase):t*1.45)
    const r=swarm?1.71+.28*sin(phase):1.32+.34*sin(phase+1)
    x=r*cos(angle)
    y=r*sin(angle)+(swarm?.35:0)
  }
  out.addScaledVector(u.side.value,x*amplitude).addScaledVector(u.up.value,y*amplitude)
  if(arc){
    const arch=q*(1-q)
    const rack=smoothstep(Math.hypot(arc.x,arc.y,arc.z),3.35,5.25)
    let bend=arch*(1.17+4.91*(1-q))*(1+.49*rack*(1-smoothstep(q,0,.32)))
    let lift=arch*(4.7-1.6*q)
    if(u.count.value>1){
      const a=slot*2.39+u.phaseShift.value
      bend*=1+.167*cos(a)*smoothstep(q,.08,.31)
      lift*=1+.3*sin(a)
    }
    out.addScaledVector(arc,bend)
    out.y+=arc.w*lift
  }
  return out.multiplyScalar(group.scale.x).add(group.position)
}

// Upload at most four luminous capsules. The same three typed arrays
// serve every frame, even when a whole carrier wing releases together.
export function dustTrails(){
  const start=new Float32Array(lampCount*4),end=start.slice(),light=start.slice()
  const lamps={value:0},p=new T.Vector3(),color=new T.Color()
  let limit=lampCount
  function collect(u,group){
    if(lamps.value>=limit)return
    const profile=weaponProfile(u.shape.value)
    const type=weaponType(u.shape.value)
    const beam=type==='beam'||type==='lightning'
    const age=u.age.value,travel=u.travel.value,delay=u.delay.value
    const slot=delay?max(0,Math.ceil((age-.18)/delay)):0
    const time=age-slot*delay
    const duration=beam?.72:.26
    if(slot>=u.count.value||time+travel<0||time>=duration)return
    const fade=u.uPlayEnvelope?.value??1
    const gain=fade*(1-smoothstep(time,duration*.37,duration))*transmitted(u,time)
    if(gain<=.001)return
    const offset=lamps.value++*4
    const radius=beam?2.84:u.departure?3.47:2.05
    sampleTrail(p,group,u,profile,slot,beam?-travel:time-.19).toArray(start,offset)
    sampleTrail(p,group,u,profile,slot,time).toArray(end,offset)
    color.copy(u.hue.value).convertLinearToSRGB().toArray(light,offset)
    start[offset+3]=radius
    end[offset+3]=beam?1:0
    light[offset+3]=gain*min(1.2,group.scale.x)
  }
  function update(flight,density){
    lamps.value=0
    limit=density<.3?1:density<.5?2:lampCount
    flight?.illuminate?.(collect)
  }
  return {update,uniforms:{lamps,start:{value:start},end:{value:end},light:{value:light}}}
}
