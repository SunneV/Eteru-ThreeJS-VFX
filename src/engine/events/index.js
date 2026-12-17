import {waterEvents} from './water.js'
import {bladeEvents} from './blades.js'
import {arcaneEvents} from './arcane.js'
import {forceEvents} from './force.js'
import {flameEvents} from './flames.js'
import {shotPlan,hasTarget,integrityAt,guided} from '../../effects/ballistics/plan.js'

// The clock contains contacts only. A change of phase, fading layer, or
// visible light by itself is not evidence that the scene received a force.
const banks=new Map()
function register(kinds,f){for(const k of kinds.split(' '))banks.set(k,f)}
register('biome tempest duel tide splash wave ripple fountain waterfall',waterEvents)
register('spirit curse breath gesture blade elemental',bladeEvents)
register('celestia grimoire umbra bolt orb laser portal meteor beam slash projectile quake crack nova implosion',arcaneEvents)
register('frontier psyche prism cataclysm rift',forceEvents)
register('mythos ritual pyre babylon burst flame sparks smoke dust',flameEvents)

const kinetic={
  impact:[1,.245],cut:[.49,.18],wave:[.44,.59],quake:[1.03,.53],blast:[1.12,.39],splash:[.58,.33]
}
// Match the actual pulse(h) calls in vault. Presentation crests, buff seals
// and highlights are excluded even when the light becomes very bright.
const vaultHits={
  1:[.55,'impact'],3:[.42,'blast'],4:[.49,'cut'],5:[.53,'wave'],8:[.6,'cut'],
  17:[.25,'wave'],18:[.52,'quake'],22:[.63,'cut'],25:[.49,'cut'],26:[.41,'blast'],
  35:[.45,'impact'],36:[.48,'quake'],37:[.56,'wave'],40:[.43,'impact'],41:[.54,'blast'],
  42:[.78,'cut'],43:[.47,'impact'],45:[.67,'quake'],46:[.43,'cut'],47:[.32,'splash'],
  48:[.48,'cut'],49:[.55,'impact'],50:[.76,'quake'],51:[.57,'cut'],52:[.56,'wave'],
  54:[.53,'impact'],57:[.53,'quake'],61:[.43,'blast'],65:[.36,'impact'],69:[.67,'quake'],
  73:[.49,'blast'],74:[.54,'impact'],78:[.56,'blast'],79:[.61,'impact'],80:[.75,'quake'],
  81:[.64,'impact'],82:[.56,'cut'],83:[.55,'impact'],85:[.39,'quake'],88:[.46,'wave'],
  89:[.67,'wave'],91:[.61,'blast'],92:[.73,'cut'],97:[.45,'blast']
}
register('vault',s=>{
  if(s.loop)return []
  if(s.id===2733)return [
    {at:1.26/5.2,type:'impact',power:.39,span:.171,x:0,y:.87},
    {at:3.9/5.2,type:'blast',power:.98,span:.36,x:.05,y:-.54}
  ]
  const row=vaultHits[s.variant]
  if(!row)return []
  const [at,type]=row,[power,span]=kinetic[type]
  return [{at,type,power,span,x:type==='cut'?.86:0,y:type==='quake'?-1:.32}]
})
register('bastion',s=>['break','impact'].includes(s.shieldMode)&&s.force>0?[
  {at:.36,type:'impact',power:.76*s.force,span:.27,x:s.impactX??0,y:s.impactY??0}
]:[])
register('volley',s=>{
  const events=[],paths=shotPlan(s)
  const count=paths.length,projected=guided(s),barrier=hasTarget(s)
  for(const p of paths){
    if(p.passes)continue
    const breach=barrier&&integrityAt(s,p.hit,...p.uv)<=0
    const type=breach?'blast':s.element==='Woda'?'splash':s.element==='Ziemia'?'quake':'impact'
    const dx=p.end[0]-p.p2[0],dy=p.end[1]-p.p2[1],d=Math.hypot(dx,dy)||1
    const power=(breach?1.26:s.arrow==='bolt'||type==='quake'?.88:.59)/Math.sqrt(1+count*.18)
    events.push({at:p.hit/s.duration,type,power,span:breach?.31:Math.min(.2,.099+1.1*(s.interval||0)),
      x:projected?dx/d:.75,y:projected?dy/d:s.pattern==='rain'?-.97:0,
      index:p.i,point:projected?p.end:undefined,breach})
  }
  return events
})

const memo=new WeakMap()
const quiet=Object.freeze([])
export function contacts(s){
  if(!s||s.main===false||s.shieldMode==='still')return quiet
  const old=memo.get(s)
  if(old)return old
  let events
  if(Array.isArray(s.contacts))events=s.contacts.map(e=>e.type==='wave'&&s.cine?{...e,shock:true}:e)
  else if(Number.isFinite(s.impactAt))events=[{at:s.impactAt,type:'impact',span:.25,power:1}]
  else events=banks.get(s.kind)?.(s)||quiet
  const list=events.length?events.filter(e=>Number.isFinite(e.at)&&e.at>=0&&e.at<1&&e.power>0)
    .map(e=>({...e,x:e.x||0,y:e.y||0,span:e.span||.25})).sort((a,b)=>a.at-b.at):quiet
  memo.set(s,list)
  return list
}
export function eventLabel(e){
  const labels={shock:'Shock wave',wave:'Wave crest',splash:'Splash',cut:'Cut',quake:'Ground impact',
    blast:'Blast',impact:'Contact',breach:'Breach'}
  const text=labels[e.breach?'breach':e.shock?'shock':e.type]||labels.impact
  return text+(e.index!=null?' '+(e.index+1):'')
}
