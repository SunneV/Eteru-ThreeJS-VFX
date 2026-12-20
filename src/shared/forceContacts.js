// Contacts of force scores (frontier, prism and psyche). Read only contact
// primitives: no particle, geometry, material or texture allocation is
// needed. A roar releases after the beam has crossed the gap.
import {forces} from '../engine/events/kit.js'
import {forceStage} from './forceScore.js'

const noop=()=>{}
const noDirection=[0,0]
export function forceContacts(play){
  return s=>{
    if(s.loop)return []
    const {add,beats}=forces(s)
    const stage=forceStage(),water=s.element==='Woda'
    const hit=(percent,origin=stage.G,strength=1,direction=noDirection,kind)=>{
      const ground=origin[1]<.3
      const type=water&&ground?'splash':kind||(strength>1.3?'blast':ground&&strength>1.08?'quake':'impact')
      add(percent/100,type,strength*(ground?.79:.69),
        direction[0]*.28+origin[0]*.27,ground?-.93:direction[1]*.26+(origin[1]-2.12)*.41)
    }
    const tools={...stage,hit,random:()=>.5,
      path:noop,arc:noop,line:noop,circle:noop,spiral:noop,zap:noop,puff:noop,solid:noop,
      rock:noop,dust:noop,fissure:noop,wall:noop,lasso:noop,eddy:noop,slide:noop,panel:noop,
      burst:(t,p,m=1)=>hit(t,p,m*1.14,undefined,'quake'),
      roar:(t,p,q,m=1)=>hit(t+15,q,m,[q[0]-p[0],q[1]-p[1]],q[1]<.3?'impact':'wave')}
    play(s,tools)
    return beats(.185)
  }
}
