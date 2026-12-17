import {formations} from '../effects/ballistics/catalog.js'
import {eventMarks} from './timing.js'
import {packs} from '../packs/index.js'
import {customEffects} from './custom.js'
import {effects as original,categories as names} from './legacy.js'
import {classify} from './taxonomy.js'
import {volleyCatalog} from '../effects/collections/volley.js'
import {plumesCatalog} from '../effects/collections/plumes.js'
import {cataclysmCatalog} from '../effects/collections/cataclysm.js'
import {elementalCatalog} from '../effects/collections/elemental.js'
import {bladeCatalog} from '../effects/collections/blade.js'
import {tracksCatalog} from '../effects/collections/tracks.js'
import {riftCatalog} from '../effects/collections/rift.js'
import {empowerCatalog} from '../effects/collections/empower.js'

export const categories=[...names,'Magic Volleys','Smoke & Eruptions','Cataclysms','Elemental Control','Heavy Clashes','Sword Arts','Footprints & Tracks','Spatial Rifts','Buffs & Auras',...packs.map(p=>p.label)]
const builtins=[
  ...original.map(e=>({...e,...classify(e)})),
  ...volleyCatalog(),...plumesCatalog(),...cataclysmCatalog(),...elementalCatalog(),
  ...bladeCatalog(),...tracksCatalog(),...riftCatalog(),...empowerCatalog(),
  ...packs.flatMap(p=>p.catalog())
]
export const effects=[...builtins,...customEffects(builtins)]
for(const e of effects){
  // Track residues, spray and the hearth already include attached detail.
  // Leave the layer stack available for optional user-added overlays.
  if(e.kind==='steps'||[168,607,803].includes(e.id))e.mods=[]
  if([4,155].includes(e.id))e.mods=e.mods.filter(m=>m!=='shards')
  if(e.id===543){
    e.mods=['bolt']
    e.colors=['#0e184b','#4270ff','#ddfbff']
    e.name='Two electric masses squeeze into a single flash and release a spray of charged fragments.'
    e.phases=[[0,'Gather'],[.21,'Approach'],[.48,'Contact'],[.62,'Separation'],[.83,'Decay']]
  }
  if([151,152,155,156].includes(e.id))e.mods=e.mods.filter(m=>m!=='smoke')
  if(e.kind==='flame'&&![405,420].includes(e.id))e.mods=e.mods.filter(k=>k!=='smoke'&&k!=='sparks')
  if(e.loop&&(e.kind==='shield'||[199,611,809].includes(e.id)))e.shieldMode='still'
}
for(const e of effects)if(e.kind==='portal'||e.kind==='rift'){
  e.realm??=e.kind==='rift'?1:2
  e.depth??=1
  e.aperture??=1
}

export const patternNames=formations
export function durationFor(s){
  if(s.id<1001)return classify({...s,style:s.style==='natural'?'cinematic':s.style}).duration
  if(s.kind==='volley'){
    const ref=effects[s.id-1]
    return +((ref.duration-(ref.count-1)*ref.interval)/(s.flightSpeed??1)+(s.count-1)*s.interval).toFixed(3)
  }
  return effects[s.id-1].duration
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
