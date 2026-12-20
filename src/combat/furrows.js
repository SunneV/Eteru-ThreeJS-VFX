import * as T from 'three'
import {brush} from '../packs/atlas/brush.js'
import {furrow} from '../packs/atlas/furrows.js'
import {flightPhase,smooth} from './plan.js'

const pathLength=e=>Math.hypot(e.end.x-e.origin.x,e.end.z-e.origin.z)
const radiusAt=(e,u)=>(.87+.28*e.radius)*(.55+.45*smooth(u/.19))

// Match the exact arc at a given elevation. Facing is measured in XZ
// relative to the launch chord, also during the slowdown of an evasion.
export function furrowPoint(e,t,y,out){
  const u=flightPhase(e,t),r=radiusAt(e,u),length=pathLength(e)
  const travel=Math.max(0,t-e.contact)*12*Math.hypot(e.heading.x,e.heading.z)
  const yaw=Math.atan2(e.fan*1.35*Math.PI*Math.cos(Math.PI*u),length+travel)
  const rise=Math.max(-1,Math.min(1,(y-.045)/r-1))
  const edge=r*(Math.sqrt(1-rise*rise)-.56)
  const side=.28*r*rise*e.fan*.58
  const x=u*(length+travel)+edge*Math.cos(yaw)-side*Math.sin(yaw)
  const z=1.35*e.fan*Math.sin(Math.PI*u)+edge*Math.sin(yaw)+side*Math.cos(yaw)
  return out.set(e.origin.x+x*e.side.z+z*e.side.x,y,e.origin.z-x*e.side.x+z*e.side.z)
}

// One emitter per blade, shared across swings. Its local X follows the
// resolved contact chord and local Z follows the lateral axis in missilePoint.
export function furrowFlight(group,c,colors,missedTail){
  const node=new T.Group()
  node.name='Crescent Furrows'
  group.add(node)
  const frame=brush(node,{colors:colors.slice(0,3),seed:c.seed,lod:c.compact?2:0,
    density:Math.min(1,5/c.shots)},'line rock box')
  const hide=()=>{node.visible=false}
  function update(t,e){
    const age=t-e.launch,after=t-e.contact
    const miss=e.defense==='evade',tail=miss?missedTail:.13
    if(age<0||after>tail+.42){hide();return}
    const u=flightPhase(e,t)
    const length=pathLength(e)
    const travel=miss?Math.max(after,0)*12*Math.hypot(e.heading.x,e.heading.z):0
    const power=smooth(age/.055)*(1-smooth(after/tail))
    const trail=1-smooth((after-tail)/.42)
    node.visible=true
    node.position.copy(e.origin).setY(0)
    node.rotation.y=-Math.atan2(e.heading.z,e.heading.x)
    const r=radiusAt(e,u)
    frame.begin(.1+.8*u,0,0)
    furrow(frame,0,0,length+travel,0,e.fan*1.35,u,r,e.fan*.58,(u*Math.max(1,Math.round(e.flight/.65)))%1,age,power,trail,e.seed&2047)
    frame.end()
  }
  return {update,hide}
}
