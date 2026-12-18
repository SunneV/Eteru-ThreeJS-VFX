// The eight collections of 2026 (IDs 1001-2700): light descriptors.
import {defineKind,definePack} from '../../core/registry.js'
import {bladeCatalog,cataclysmCatalog,elementalCatalog,empowerCatalog,plumesCatalog,riftCatalog,tracksCatalog,volleyCatalog} from './catalog.js'
import {bladeHits,cataclysmHits,elementalHits,riftHits} from './contacts.js'
import {volleyContacts} from '../ballistics/contacts.js'
import {barrage} from '../ballistics/score.js'
import {volleyControls} from '../ballistics/controls.js'
import {portalRows} from '../../core/controls.js'

export const volleys=definePack({key:'volley',label:'Magic Volleys',search:{group:e=>arsenal(e)?'arsenal':'v'+e.variant},catalog:volleyCatalog,
  kinds:[defineKind({kind:'volley',controls:volleyControls,marks:s=>{
    const launch=1-(s.count-1)*s.interval/s.duration
    return [[0,'Charge'],[launch*.184,'Launch'],[launch*.42,'Flight'],[launch*.699,'Impact']]
  },score:{author:barrage},search:{arsenal},contacts:volleyContacts,
    // An edited salvo keeps the flight time of its record.
    duration:(s,ref)=>+((ref.duration-(ref.count-1)*ref.interval)/(s.flightSpeed??1)+(s.count-1)*s.interval).toFixed(3)})]})
export const smoke=definePack({key:'plumes',label:'Smoke & Eruptions',search:{group:blocks('plumes',8)},catalog:plumesCatalog,
  kinds:[defineKind({kind:'plumes',controls:{measure:'plume'},phases:[[0,'Emission'],[.23,'Rise'],[.57,'Drift'],[.84,'Dispersion']],score:{ending:'The outer wisps disperse into the air.'}})]})
export const cataclysms=definePack({key:'cataclysm',label:'Cataclysms',search:{group:blocks('cataclysm',12)},catalog:cataclysmCatalog,
  kinds:[defineKind({kind:'cataclysm',controls:{measure:'vortex'},phases:[[0,'Omen'],[.22,'Focus'],[.44,'Cataclysm'],[.76,'Echo']],score:{trim:true},contacts:cataclysmHits})]})
export const elements=definePack({key:'elemental',label:'Elemental Control',search:{group:blocks('elemental',10)},catalog:elementalCatalog,
  kinds:[defineKind({kind:'elemental',controls:{measure:'vortex'},phases:[[0,'Weave'],[.24,'Flow'],[.53,'Climax'],[.79,'Dispersion']],contacts:elementalHits})]})
export const blades=definePack({key:'blade',label:'Heavy Clashes',search:{group:blocks('blade',10)},catalog:bladeCatalog,
  categories:[{key:'heavy-clashes',label:'Heavy Clashes'},{key:'sword-arts',label:'Sword Arts'}],
  kinds:[defineKind({kind:'blade',controls:{measure:'sweep'},phases:[[0,'Wind-up'],[.19,'Slash'],[.51,'Impact'],[.82,'Fade-out']],score:{trim:true},contacts:bladeHits})]})
export const footprints=definePack({key:'tracks',label:'Footprints & Tracks',search:{group:blocks('tracks',10)},catalog:tracksCatalog,
  kinds:[defineKind({kind:'tracks',controls:{rigid:true},loopMarks:false,phases:[[0,'First step'],[.21,'Tracks'],[.56,'Residue'],[.83,'Fade-out']],score:{ending:'The remaining prints fade from the surface.'}})]})
export const rifts=definePack({key:'rift',label:'Spatial Rifts',search:{group:blocks('rift',10)},catalog:riftCatalog,
  kinds:[defineKind({kind:'rift',controls:{rigid:true,title:'Portal',fields:portalRows},phases:[[0,'Fracture'],[.16,'Tear'],[.31,'Opening'],[.75,'Closing']],score:{ending:'The opening narrows until the edges meet.'},search:{families:['gates']},contacts:riftHits,defaults:{realm:1,depth:1,aperture:1}})]})
export const buffs=definePack({key:'empower',label:'Buffs & Auras',search:{group:blocks('empower',8)},catalog:empowerCatalog,
  kinds:[defineKind({kind:'empower',controls:{measure:'aura'},phases:[[0,'Pulse'],[.2,'Empower'],[.52,'Aura'],[.82,'Fade']],search:{tags:'buff power up boost empower'}})]})
function blocks(kind,size){return e=>kind+Math.floor(e.variant/size)}
const arsenalVariants=new Set([12,20,29])
function arsenal(e){return arsenalVariants.has(e.variant)}

export const collections=[volleys,smoke,cataclysms,elements,blades,footprints,rifts,buffs]
