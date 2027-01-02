// Editor controls as data. A kind lists rows in its descriptor
// (controls.clip, controls.lead, controls.fields); ui/inspector.js renders
// them. A value or option list may be a function of (state, ui), where ui
// gives records, byId and names.
export const range=key=>({type:'range',key})
export const select=(key,label,options,value?)=>({type:'select',key,label,options,value})
// A field for free text. It is taken over when the reader leaves it.
export const text=(key,label,longest)=>({type:'text',key,label,longest})
export const hint=text=>({type:'hint',text})
export const pair=(...keys)=>({type:'pair',keys})
export const when=(test,...rows)=>rows.map(row=>({...row,when:test}))

// Clip pickers of the studies: the motif (six compositions each, from
// `start`) or, for water, every record of the water pool.
const motifs={4761:'Light vaults',4767:'Water ribbons',4773:'Fire orbs',4779:'Hearths'}
export function studyClip(start,pool?){
  const list=(s,ui)=>pool?ui.records.filter(pool):[0,1,2,3,4,5].map(i=>ui.byId.get(start(s)+i)).filter(Boolean)
  return [
    select('studyClip','Motif',motifs,s=>pool?4767:start(s)),
    select('studyClipID','Composition',(s,ui)=>Object.fromEntries(list(s,ui).map(e=>[e.id,ui.names(e)[0]])),s=>s.id),
    hint((s,ui)=>ui.names(s)[1])
  ]
}

// The world beyond a portal or rift.
export const portalRows=[select('realm','Beyond the portal',['Void','Ringed planet','Sunken city','Event horizon']),
  ...when(s=>s.realm!=null,range('depth')),range('aperture')]

// Measurement labels of the shared size and motion ranges by material
// (controls.measure). The stored fields keep one schema for every kind.
export const measures={
  fire:['Flame spread','Flame height','Embers and sparks','Convection'],
  water:['Water spread','Crest height','Spray and foam','Choppiness'],
  plume:['Plume width','Plume height','Plume density','Eddies'],
  field:['Field width','Field height','Particle density','Drift'],
  vortex:['Vortex diameter','Column height','Particle density','Eddies'],
  sweep:['Sweep reach','Arc height','Spark density','Trail turbulence'],
  aura:['Aura radius','Aura height','Mote density','Turbulence'],
  discharge:['Field width','Discharge height','Particle density','Turbulence']
}
