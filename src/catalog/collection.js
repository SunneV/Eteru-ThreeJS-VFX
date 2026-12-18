import '../kinds.js'
import {allPacks,kindOf} from '../core/registry.js'
import {formations} from '../effects/ballistics/catalog.js'
import {eventMarks} from './timing.js'
import {customEffects} from './custom.js'
import {effects as original,categories as names} from './legacy.js'
import {classify} from './taxonomy.js'

// Packs fill the library in registration order (src/kinds.js). Classic
// records come from the legacy catalog.
const shelves=allPacks().filter(p=>p.catalog)
export const categories=[...names,...shelves.flatMap(p=>(p.categories??[p]).map(c=>c.label))]
const origin=new Map()
const from=(key,list)=>{for(const e of list)origin.set(e,key);return list}
const builtins=[
  ...from('classic',original.map(e=>({...e,...classify(e)}))),
  ...shelves.flatMap(p=>from(p.key,p.catalog()))
]
export const effects=[...builtins,...from('custom',customEffects(builtins))]
for(const e of effects){
  // Track residues, spray and the hearth already include attached detail.
  // Leave the layer stack available for optional user-added overlays.
  if([168,607,803].includes(e.id))e.mods=[]
  if([4,155].includes(e.id))e.mods=e.mods.filter(m=>m!=='shards')
  if(e.id===543){
    e.mods=['bolt']
    e.colors=['#0e184b','#4270ff','#ddfbff']
    e.name='Two electric masses squeeze into a single flash and release a spray of charged fragments.'
    e.phases=[[0,'Gather'],[.21,'Approach'],[.48,'Contact'],[.62,'Separation'],[.83,'Decay']]
  }
  if([151,152,155,156].includes(e.id))e.mods=e.mods.filter(m=>m!=='smoke')
  if(e.loop&&[199,611,809].includes(e.id))e.shieldMode='still'
  const d=kindOf(e.kind)
  d.normalize?.(e)
  if(d.defaults)for(const [key,value] of Object.entries(d.defaults))e[key]??=value
}
// Public IDs and keys: see src/catalog/identity.js and ids.lock.json.
export const byId=new Map(effects.map(e=>[e.id,e]))
export const packKeyOf=e=>origin.get(byId.get(e.id))

export const patternNames=formations
export function durationFor(s){
  const d=kindOf(s.kind)
  // Classic emitters derive their take from the emitter period of the look.
  if(d.period)return classify({...s,style:s.style==='natural'?'cinematic':s.style}).duration
  const ref=byId.get(s.id)
  return d.duration?d.duration(s,ref):ref.duration
}
export function timeMarks(s){
  if(s.phases?.length && Array.isArray(s.phases[0]))return s.phases
  if(s.id===2733)return [[0,'Condensation'],[1.26/5.2,'Impact'],[1.72/5.2,'Crown'],[1.9/5.2,'Dispersion'],[3.26/5.2,'Volley'],[.75,'Burst']]
  if(s.shieldMode==='powered')return [[0,'Charging'],[.25,'Flow'],[.5,'Resonance'],[.75,'Return']]
  if(s.shieldMode==='raise')return [[0,'Assembly'],[.24,'Stable field'],[.8,'Dispersion']]
  if(s.shieldMode==='still')return [[0,'Static field']]
  if(s.kind==='bastion')return [[0,'Protective field'],[.36,'Impact'],[.52,'Response'],[.8,s.loop?'Recovery':'Fade-out']]
  const events=eventMarks(s)
  if(events)return events

  if(s.kind==='volley'){
    const launch=1-(s.count-1)*s.interval/s.duration
    return [[0,'Charge'],[launch*.184,'Launch'],[launch*.42,'Flight'],[launch*.699,'Impact']]
  }
  const marks={
    volley:[[0,'Charge'],[.18,'Launch'],[.42,'Flight'],[.73,'Impact']],
    blade:[[0,'Wind-up'],[.19,'Slash'],[.51,'Impact'],[.82,'Fade-out']],
    cataclysm:[[0,'Omen'],[.22,'Focus'],[.44,'Cataclysm'],[.76,'Echo']],
    elemental:[[0,'Weave'],[.24,'Flow'],[.53,'Climax'],[.79,'Dispersion']],
    empower:[[0,'Pulse'],[.2,'Empower'],[.52,'Aura'],[.82,'Fade']],
    tracks:[[0,'First step'],[.21,'Tracks'],[.56,'Residue'],[.83,'Fade-out']],
    plumes:[[0,'Emission'],[.23,'Rise'],[.57,'Drift'],[.84,'Dispersion']],
    rift:[[0,'Fracture'],[.16,'Tear'],[.31,'Opening'],[.75,'Closing']],
    burst:[[0,'Ignition'],[.09,'Explosion'],[.31,'Shards'],[.65,'Smoke']],
    projectile:[[0,'Start'],[.18,'Flight'],[.66,'Impact'],[.83,'Trail']],
    meteor:[[0,'Ignition'],[.17,'Descent'],[.61,'Impact'],[.86,'Echo']]
  }
  if(s.loop&&s.kind!=='tracks')return [[0,'Start'],[.25,'¼ cycle'],[.5,'½ cycle'],[.75,'¾ cycle']]
  return marks[s.kind]||[[0,'Start'],[.18,'Build-up'],[.46,'Peak'],[.81,'Fade-out']]
}
