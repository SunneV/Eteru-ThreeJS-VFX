// The eight collections of 2026 (IDs 1001-2700): light descriptors.
import {defineKind,definePack} from '../../core/registry.js'
import {bladeCatalog,cataclysmCatalog,elementalCatalog,empowerCatalog,plumesCatalog,riftCatalog,tracksCatalog,volleyCatalog} from './catalog.js'
import {bladeHits,cataclysmHits,elementalHits,riftHits} from './contacts.js'
import {volleyContacts} from '../ballistics/contacts.js'
import {barrage} from '../ballistics/score.js'
import {volleyControls} from '../ballistics/controls.js'
import {portalRows} from '../../core/controls.js'

const tax=(type,role,archetype)=>({type,role,archetype})
const plumesBlocks=[
  tax('smoke','ambient','fire-plume'),tax('smoke','ambient','fire-plume'),tax('smoke','ambient','fire-plume'),
  tax('smoke','ambient','fire-plume'),tax('smoke','ambient','fire-plume'),tax('smoke','ambient','fire-plume'),
  tax('smoke','ambient','fire-plume'),tax('smoke','ambient','fire-plume'),tax('fire','environment','fire-plume'),
  tax('fire','environment','fire-plume'),tax('weather','environment','weather-sky'),tax('smoke','ambient','fire-plume'),
  tax('weather','environment','weather-sky'),tax('weather','environment','weather-sky'),tax('weather','environment','weather-sky'),
  tax('wind','environment','vortex-gravity'),tax('weather','environment','weather-sky'),tax('debris','environment','debris-fracture'),
  tax('explosion','attack','burst-explosion'),tax('debris','environment','debris-fracture'),tax('debris','environment','debris-fracture'),
  tax('explosion','attack','burst-explosion'),tax('footstep','movement','aura-trail'),tax('water-flow','environment','water-fluid'),
  tax('debris','environment','debris-fracture')
]
const cataclysmBlocks=[
  tax('impact','attack','shockwave-ground'),tax('summon','support','aura-trail'),tax('volley','attack','projectile-volley'),
  tax('volley','attack','projectile-volley'),tax('rift','attack','vortex-gravity'),tax('environment','environment','weather-sky'),
  tax('portal','movement','vortex-gravity'),tax('wind','attack','vortex-gravity'),tax('aura','support','aura-trail'),
  tax('barrier','defense','shield-barrier'),tax('water-flow','attack','water-fluid'),tax('seal','support','rune-seal'),
  tax('volley','attack','projectile-volley'),tax('beam','attack','beam-ray'),tax('explosion','attack','burst-explosion'),
  tax('beam','attack','beam-ray'),tax('seal','support','rune-seal'),tax('explosion','attack','burst-explosion'),
  tax('aura','support','vortex-gravity'),tax('explosion','attack','burst-explosion')
]
const elementalBlocks=[
  tax('water-flow','environment','water-fluid'),tax('water-flow','attack','water-fluid'),tax('water-flow','defense','water-fluid'),
  tax('water-flow','environment','water-fluid'),tax('ice','attack','debris-fracture'),tax('water-flow','environment','water-fluid'),
  tax('ground-mark','attack','shockwave-ground'),tax('debris','attack','vortex-gravity'),tax('shockwave','attack','shockwave-ground'),
  tax('slash','attack','vortex-gravity'),tax('wind','defense','weather-sky'),tax('slash','attack','slash-blade'),
  tax('shockwave','attack','shockwave-ground'),tax('fire','attack','fire-plume'),tax('fire','attack','fire-plume'),
  tax('fire','ambient','fire-plume'),tax('lightning','attack','lightning-arc'),tax('growth','environment','aura-trail'),
  tax('growth','environment','aura-trail'),tax('aura','support','aura-trail'),tax('wind','attack','vortex-gravity'),
  tax('aura','support','vortex-gravity'),tax('seal','support','rune-seal'),tax('ice','environment','vortex-gravity')
]
const bladeOverrides={
  6:tax('barrier','defense','shield-barrier'),
  14:tax('volley','attack','projectile-volley'),
  19:tax('volley','attack','projectile-volley'),
  24:tax('projectile','attack','projectile-volley'),
  27:tax('trail','movement','aura-trail'),
  31:tax('explosion','attack','burst-explosion')
}
// Every ten variants share one motion score. Changing the material must keep
// the same weapon and the same direction of travel.
const swing=(weapon,clip='sword_horizontal_slash')=>({action:'melee',weapon,clip})
const bladePreview={
  0:swing('greatsword','sword_overhead_cleave'),
  1:swing('axe'),2:swing('sword','sword_rising_cut'),
  3:swing('hammer','sword_overhead_cleave'),
  4:swing('spear','sword_thrust'),5:swing('sword'),
  6:{action:'guard'},7:swing('scythe'),
  8:swing('spear','sword_thrust'),9:swing('dagger'),
  10:swing('greatsword','sword_overhead_cleave'),11:swing('spear'),
  12:{action:'movement'},13:swing('greatsword','sword_rising_cut'),
  14:{action:'archery'},15:{action:'cast'},
  16:swing('katana'),17:swing('katana','sword_rising_cut'),
  // Constellation Bow draws its own spectral bowstring and releases three rays.
  18:swing('katana'),19:{action:'summon'},
  20:swing('sword','sword_rising_cut'),21:swing('dagger'),
  22:swing('katana'),23:swing('sword','sword_thrust'),
  24:{action:'cast'},25:{action:'cast'},
  26:swing('katana'),27:{action:'movement'},
  28:swing('sword','sword_overhead_cleave'),29:swing('scythe'),
  30:swing('scythe'),31:swing('greatsword','sword_overhead_cleave')
}
const empowerBlocks=[
  tax('buff','support','aura-trail'),tax('buff','support','aura-trail'),tax('buff','movement','aura-trail'),
  tax('seal','support','rune-seal'),tax('heal','support','aura-trail'),tax('buff','support','slash-blade'),
  tax('barrier','defense','shield-barrier'),tax('aura','support','vortex-gravity'),tax('buff','support','aura-trail'),
  tax('buff','support','aura-trail'),tax('barrier','defense','shield-barrier'),tax('trail','movement','aura-trail'),
  tax('buff','support','aura-trail'),tax('seal','support','rune-seal'),tax('heal','support','aura-trail')
]

export const volleys=definePack({key:'volley',label:'Magic Volleys',search:{group:e=>arsenal(e)?'arsenal':'v'+e.variant},catalog:volleyCatalog,
  kinds:[defineKind({kind:'volley',preview:s=>({
    action:(s.arrow&&s.arrow!=='native'||s.variant===0||s.pattern==='bow')?'archery':'cast',
    delivery:'volley'
  }),controls:volleyControls,marks:s=>{
    const launch=1-(s.count-1)*s.interval/s.duration
    return [[0,'Charge'],[launch*.184,'Launch'],[launch*.42,'Flight'],[launch*.699,'Impact']]
  },score:{author:barrage},search:{arsenal,taxonomy:tax('volley','attack','projectile-volley')},contacts:volleyContacts,
    // An edited salvo keeps the flight time of its record.
    duration:(s,ref)=>+((ref.duration-(ref.count-1)*ref.interval)/(s.flightSpeed??1)+(s.count-1)*s.interval).toFixed(3),
    interface:{inputs:{count:{type:'integer',min:1,max:24,default:5,bind:['render.params.count']},
      payload:{type:'enum',enum:volleyControls.options.payload,label:'Projectile shape',bind:['render.params.payload']},
      interval:{type:'number',min:0,max:0.25,default:0.085,bind:['render.params.interval']},
      damagePerHit:{type:'number',min:0.05,max:2,default:0.39,bind:['render.params.damagePerHit']}},
      anchors:{origin:[0,0,0],muzzle:[-3.4,2.1,1.1],target:[2.2,2.6,-0.1],impact:[2.2,2.6,-0.1]},
      events:['contact','impact'],actions:['launch','start','stop']}})]})
export const smoke=definePack({key:'plumes',label:'Smoke & Eruptions',search:{group:blocks('plumes',8)},catalog:plumesCatalog,
  kinds:[defineKind({kind:'plumes',controls:{measure:'plume'},phases:[[0,'Emission'],[.23,'Rise'],[.57,'Drift'],[.84,'Dispersion']],search:{taxonomy:tax('smoke','ambient','fire-plume'),classify:e=>plumesBlocks[Math.floor(e.variant/8)]},score:{ending:'The outer wisps disperse into the air.'}})]})
export const cataclysms=definePack({key:'cataclysm',label:'Cataclysms',search:{group:blocks('cataclysm',12)},catalog:cataclysmCatalog,
  kinds:[defineKind({kind:'cataclysm',controls:{measure:'vortex'},phases:[[0,'Omen'],[.22,'Focus'],[.44,'Cataclysm'],[.76,'Echo']],search:{taxonomy:tax('explosion','attack','burst-explosion'),classify:e=>cataclysmBlocks[Math.floor(e.variant/12)]},score:{trim:true},contacts:cataclysmHits})]})
export const elements=definePack({key:'elemental',label:'Elemental Control',search:{group:blocks('elemental',10)},catalog:elementalCatalog,
  kinds:[defineKind({kind:'elemental',controls:{measure:'vortex'},phases:[[0,'Weave'],[.24,'Flow'],[.53,'Climax'],[.79,'Dispersion']],search:{taxonomy:tax('water-flow','environment','water-fluid'),classify:e=>elementalBlocks[Math.floor(e.variant/10)]},contacts:elementalHits})]})
export const blades=definePack({key:'blade',label:'Heavy Clashes',search:{group:blocks('blade',10)},catalog:bladeCatalog,
  categories:[{key:'heavy-clashes',label:'Heavy Clashes'},{key:'sword-arts',label:'Sword Arts'}],
  kinds:[defineKind({kind:'blade',preview:s=>bladePreview[Math.floor(s.variant/10)],controls:{measure:'sweep'},phases:[[0,'Wind-up'],[.19,'Slash'],[.51,'Impact'],[.82,'Fade-out']],search:{taxonomy:tax('slash','attack','slash-blade'),classify:e=>bladeOverrides[Math.floor(e.variant/10)]},score:{trim:true},contacts:bladeHits,
    interface:{anchors:{origin:[0,0,0],impact:[0,1.4,0]},events:['cut','impact'],actions:['start','stop']}})]})
export const footprints=definePack({key:'tracks',label:'Footprints & Tracks',search:{group:blocks('tracks',10)},catalog:tracksCatalog,
  kinds:[defineKind({kind:'tracks',controls:{rigid:true},loopMarks:false,phases:[[0,'First step'],[.21,'Tracks'],[.56,'Residue'],[.83,'Fade-out']],search:{taxonomy:tax('footstep','movement','aura-trail')},score:{ending:'The remaining prints fade from the surface.'}})]})
export const rifts=definePack({key:'rift',label:'Spatial Rifts',search:{group:blocks('rift',10)},catalog:riftCatalog,
  kinds:[defineKind({kind:'rift',controls:{rigid:true,title:'Portal',fields:portalRows},phases:[[0,'Fracture'],[.16,'Tear'],[.31,'Opening'],[.75,'Closing']],score:{ending:'The opening narrows until the edges meet.'},search:{families:['gates'],taxonomy:tax('rift','movement','vortex-gravity')},contacts:riftHits,defaults:{realm:1,depth:1,aperture:1}})]})
export const buffs=definePack({key:'empower',label:'Buffs & Auras',search:{group:blocks('empower',8)},catalog:empowerCatalog,
  kinds:[defineKind({kind:'empower',controls:{measure:'aura'},phases:[[0,'Pulse'],[.2,'Empower'],[.52,'Aura'],[.82,'Fade']],search:{tags:'buff power up boost empower',taxonomy:tax('buff','support','aura-trail'),classify:e=>empowerBlocks[Math.floor(e.variant/8)]}})]})
function blocks(kind,size){return e=>kind+Math.floor(e.variant/size)}
const arsenalVariants=new Set([12,20,29])
function arsenal(e){return arsenalVariants.has(e.variant)}

export const collections=[volleys,smoke,cataclysms,elements,blades,footprints,rifts,buffs]
