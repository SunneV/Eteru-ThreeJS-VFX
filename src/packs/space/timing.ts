import {struck,wardModes} from '../../core/wardModes.js'
import {breachDelay,launchDelay,spaceWeapons,weaponProfile} from './catalog.js'

const smooth=x=>{
  const u=Math.max(0,Math.min(1,x))
  return u*u*(3-2*u)
}
export const fieldExtent=(elapsed,hit,impact=false)=>smooth(elapsed/.8)*(1-smooth((hit-(impact?.76:0))/1.15))
export const fieldHit=.36
export {wardModes as fieldModes,struck as isShot}
export const flightOf=s=>s.flight??spaceWeapons[s.variant]?.flight??1
export const travelTime=s=>launchDelay+flightOf(s)
export const weaponDuration=s=>travelTime(s)+2
export const patternOf=variant=>{
  switch(weaponProfile(variant)){
    case 'swarm':return [6,.095]
    case 'comet':return [5,.07]
    case 'pulse':return [5,.11]
    default:return [1,0]
  }
}

export function fieldContacts(s){
  if(!struck(s.shieldMode)||s.force===0)return []
  const hits:{type:string,at:number,power:number,span:number,x:number,y?:number,breach?:boolean}[]=[{type:'impact',at:fieldHit,power:.86*(s.force??1),span:.34,x:s.impactX??0,y:s.impactY??0}]
  if(s.shieldMode==='break')hits.push({type:'blast',breach:true,at:fieldHit+breachDelay/s.duration,power:1,span:.29,x:1})
  return hits
}
export function shotContacts(s){
  const [count,delay]=patternOf(s.variant)
  const span=s.duration??weaponDuration(s)
  const profile=weaponProfile(s.variant)
  const power=['pulsar','rocket','swarm'].includes(profile)?1.43:1
  const secondary=profile==='swarm'?.73:.42
  return Array.from({length:count},(_,i)=>({at:(travelTime(s)+delay*i)/span,
    type:'impact',power:i>0?secondary:power,span:count>1?.14:.27,x:1}))
}
export function fieldMarks(s){
  if(s.shieldMode==='still')return [[0,'Static field']]
  if(s.shieldMode==='raise')return [[0,'Assembly'],[.24,'Sustain'],[.8,'Dispersion']]
  if(s.shieldMode==='powered')return [[0,'Charge'],[.25,'Flow'],[.5,'Resonance'],[.75,'Return']]
  return [[0,'Force field'],[.16,'Release'],[fieldHit,'Impact'],[.53,s.shieldMode==='break'?'Breach':'Wave crest'],[.82,s.shieldMode==='break'?'Fade':'Recovery']]
}
export function shotMarks(s){
  const span=s.duration??weaponDuration(s)
  return [[0,'Gather'],[launchDelay/span,'Release'],[travelTime(s)/span,'Impact'],[1-.95/span,'Dissolve']]
}
