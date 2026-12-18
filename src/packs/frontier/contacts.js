// Contacts of force scores (frontier, prism and psyche). Read only contact
// primitives: no particle, geometry, material or texture allocation is
// needed. A roar releases after the beam has crossed the gap.
import {forces} from '../../engine/events/kit.js'
import {forceStage,frontierScore} from './score.js'

const noop=()=>{}
export function forceContacts(play){
  return s=>{
    if(s.loop)return []
    const {add,beats}=forces(s)
    const stage=forceStage(),water=s.element==='Woda'
    const hit=(t,o=stage.G,m=1,d=[0,0],kind)=>{
      const ground=o[1]<.3
      const type=water&&ground?'splash':kind||(m>1.3?'blast':ground&&m>1.08?'quake':'impact')
      add(t/100,type,m*(ground?.79:.69),d[0]*.28+o[0]*.27,ground?-.93:d[1]*.26+(o[1]-2.12)*.41)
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
export const frontierContacts=forceContacts((s,tools)=>frontierScore(s.variant??s.id-3001,tools))
