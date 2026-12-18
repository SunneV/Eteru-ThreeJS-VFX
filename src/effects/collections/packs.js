// The eight collections of 2026 (IDs 1001-2700): one pack and one kind each.
import {defineKind,definePack} from '../../core/registry.js'
import {volley,volleyCatalog} from './volley.js'
import {plumes,plumesCatalog} from './plumes.js'
import {cataclysm,cataclysmCatalog} from './cataclysm.js'
import {elemental,elementalCatalog} from './elemental.js'
import {blade,bladeCatalog} from './blade.js'
import {tracks,tracksCatalog} from './tracks.js'
import {rift,riftCatalog} from './rift.js'
import {empower,empowerCatalog} from './empower.js'
import {bladeHits,cataclysmHits,elementalHits,riftHits} from './contacts.js'
import {volleyContacts} from '../ballistics/contacts.js'
import {volleyCamera} from '../ballistics/camera.js'
import {drawBlade,drawVolley} from '../ballistics/combat.js'
import {volleyPick} from '../ballistics/pick.js'
import {barrage} from '../ballistics/score.js'
import {volleyControls} from '../ballistics/controls.js'
import {portalRows} from '../../core/controls.js'
import {drawNature} from '../../engine/flat/nature.js'
import {riftFlat} from '../../engine/flat/portal.js'

export const volleys=definePack({key:'volley',label:'Magic Volleys',search:{group:e=>arsenal(e)?'arsenal':'v'+e.variant},catalog:volleyCatalog,
  kinds:[defineKind({kind:'volley',render:volley,controls:volleyControls,marks:s=>{
    const launch=1-(s.count-1)*s.interval/s.duration
    return [[0,'Charge'],[launch*.184,'Launch'],[launch*.42,'Flight'],[launch*.699,'Impact']]
  },score:{author:barrage},search:{arsenal},flat:drawVolley,pick:volleyPick,camera:volleyCamera,contacts:volleyContacts,
    // An edited salvo keeps the flight time of its record.
    duration:(s,ref)=>+((ref.duration-(ref.count-1)*ref.interval)/(s.flightSpeed??1)+(s.count-1)*s.interval).toFixed(3)})]})
export const smoke=definePack({key:'plumes',label:'Smoke & Eruptions',search:{group:blocks('plumes',8)},catalog:plumesCatalog,
  kinds:[defineKind({kind:'plumes',render:plumes,controls:{measure:'plume'},phases:[[0,'Emission'],[.23,'Rise'],[.57,'Drift'],[.84,'Dispersion']],score:{ending:'The outer wisps disperse into the air.'},look:{light:2},flat:drawNature,camera:{rig:'smoke',calm:true,slope:1}})]})
export const cataclysms=definePack({key:'cataclysm',label:'Cataclysms',search:{group:blocks('cataclysm',12)},catalog:cataclysmCatalog,
  kinds:[defineKind({kind:'cataclysm',render:cataclysm,controls:{measure:'vortex'},phases:[[0,'Omen'],[.22,'Focus'],[.44,'Cataclysm'],[.76,'Echo']],score:{trim:true},look:{light:19},camera:{rig:'blast',shot:'rise'},contacts:cataclysmHits})]})
export const elements=definePack({key:'elemental',label:'Elemental Control',search:{group:blocks('elemental',10)},catalog:elementalCatalog,
  kinds:[defineKind({kind:'elemental',render:elemental,controls:{measure:'vortex'},phases:[[0,'Weave'],[.24,'Flow'],[.53,'Climax'],[.79,'Dispersion']],camera:{rig:'elemental'},contacts:elementalHits,loopRestart:true})]})
export const blades=definePack({key:'blade',label:'Heavy Clashes',search:{group:blocks('blade',10)},catalog:bladeCatalog,
  categories:[{key:'heavy-clashes',label:'Heavy Clashes'},{key:'sword-arts',label:'Sword Arts'}],
  kinds:[defineKind({kind:'blade',render:blade,controls:{measure:'sweep'},phases:[[0,'Wind-up'],[.19,'Slash'],[.51,'Impact'],[.82,'Fade-out']],score:{trim:true},flat:drawBlade,camera:{rig:'edge',shot:'track'},contacts:bladeHits})]})
export const footprints=definePack({key:'tracks',label:'Footprints & Tracks',search:{group:blocks('tracks',10)},catalog:tracksCatalog,
  kinds:[defineKind({kind:'tracks',render:tracks,controls:{rigid:true},loopMarks:false,phases:[[0,'First step'],[.21,'Tracks'],[.56,'Residue'],[.83,'Fade-out']],score:{ending:'The remaining prints fade from the surface.'},look:{close:true,light:2.5},flat:drawNature,camera:{rig:'trail',calm:true},loopRestart:true})]})
export const rifts=definePack({key:'rift',label:'Spatial Rifts',search:{group:blocks('rift',10)},catalog:riftCatalog,
  kinds:[defineKind({kind:'rift',render:rift,controls:{rigid:true,title:'Portal',fields:portalRows},phases:[[0,'Fracture'],[.16,'Tear'],[.31,'Opening'],[.75,'Closing']],score:{ending:'The opening narrows until the edges meet.'},search:{families:['gates']},look:{light:13},flat:riftFlat,camera:{rig:'portal'},contacts:riftHits,defaults:{realm:1,depth:1,aperture:1}})]})
export const buffs=definePack({key:'empower',label:'Buffs & Auras',search:{group:blocks('empower',8)},catalog:empowerCatalog,
  kinds:[defineKind({kind:'empower',render:empower,controls:{measure:'aura'},phases:[[0,'Pulse'],[.2,'Empower'],[.52,'Aura'],[.82,'Fade']],search:{tags:'buff power up boost empower'},camera:{rig:'aura'}})]})
// Library cards group variations in blocks of `size`; the golden arsenal
// volleys share one card.
function blocks(kind,size){return e=>kind+Math.floor(e.variant/size)}
function arsenal(e){return [12,20,29].includes(e.variant)}

export const collections=[volleys,smoke,cataclysms,elements,blades,footprints,rifts,buffs]
