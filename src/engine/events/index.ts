import {wardContact} from '../../core/wardModes.js'
import {landings,takeOf} from '../../core/forms.js'
import {kindOf} from '../../core/registry.js'

// The clock contains contacts only. A change of phase, fading layer, or
// visible light by itself is not evidence that the scene received a force.
// Each kind declares its contacts (descriptor field `contacts`).
const memo=new WeakMap()
const quiet=Object.freeze([])
export function contacts(s){
  if(!s||s.main===false||s.shieldMode==='still')return quiet
  const old=memo.get(s)
  if(old)return old
  let events
  if(Array.isArray(s.contacts))events=s.contacts.map(e=>e.type==='wave'&&s.cine?{...e,shock:true}:e)
  else if(Number.isFinite(s.impactAt))events=[{at:s.impactAt,type:'impact',span:.25,power:1}]
  else events=ownContacts(s)
  const list=events.length?events.filter(e=>Number.isFinite(e.at)&&e.at>=0&&e.at<1&&e.power>0)
    .map(e=>({...e,x:e.x||0,y:e.y||0,span:e.span||.25})).sort((a,b)=>a.at-b.at):quiet
  memo.set(s,list)
  return list
}
// The contacts of the kind, moved by the time a version adds before and after.
function ownContacts(s){
  const landing=s.form&&landings[s.form]
  if(landing)return s.loop?quiet:(landing[0].length?landing:[landing]).map(([at,power])=>({at,type:'blast',power,span:landing[0].length?.9:.3,y:-1}))
  const {lead,tail}=takeOf(s),of=kindOf(s.kind).contacts??(s.shieldMode?wardContact:null)
  if(!lead&&!tail)return of?.(s)||quiet
  const first=s.duration-lead-tail
  return (of?.({...s,duration:first})||quiet).map(e=>({...e,at:(lead+e.at*first)/s.duration}))
}
export function eventLabel(e,_language?:string){
  const labels={shock:'Shock wave',wave:'Wave crest',splash:'Splash',cut:'Cut',quake:'Ground impact',
    blast:'Blast',impact:'Contact',breach:'Breach'}
  const text=labels[e.breach?'breach':e.shock?'shock':e.type]||labels.impact
  return text+(e.index!=null?' '+(e.index+1):'')
}
