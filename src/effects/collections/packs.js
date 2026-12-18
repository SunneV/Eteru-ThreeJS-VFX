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
import {drawNature} from '../../engine/flat/nature.js'
import {riftFlat} from '../../engine/flat/portal.js'

export const volleys=definePack({key:'volley',label:'Magic Volleys',catalog:volleyCatalog,
  kinds:[defineKind({kind:'volley',render:volley,flat:drawVolley,pick:volleyPick,camera:volleyCamera,contacts:volleyContacts,
    // An edited salvo keeps the flight time of its record.
    duration:(s,ref)=>+((ref.duration-(ref.count-1)*ref.interval)/(s.flightSpeed??1)+(s.count-1)*s.interval).toFixed(3)})]})
export const smoke=definePack({key:'plumes',label:'Smoke & Eruptions',catalog:plumesCatalog,
  kinds:[defineKind({kind:'plumes',render:plumes,look:{light:2},flat:drawNature,camera:{rig:'smoke',calm:true,slope:1}})]})
export const cataclysms=definePack({key:'cataclysm',label:'Cataclysms',catalog:cataclysmCatalog,
  kinds:[defineKind({kind:'cataclysm',render:cataclysm,look:{light:19},camera:{rig:'blast',shot:'rise'},contacts:cataclysmHits})]})
export const elements=definePack({key:'elemental',label:'Elemental Control',catalog:elementalCatalog,
  kinds:[defineKind({kind:'elemental',render:elemental,camera:{rig:'elemental'},contacts:elementalHits,loopRestart:true})]})
export const blades=definePack({key:'blade',label:'Heavy Clashes',catalog:bladeCatalog,
  categories:[{key:'heavy-clashes',label:'Heavy Clashes'},{key:'sword-arts',label:'Sword Arts'}],
  kinds:[defineKind({kind:'blade',render:blade,flat:drawBlade,camera:{rig:'edge',shot:'track'},contacts:bladeHits})]})
export const footprints=definePack({key:'tracks',label:'Footprints & Tracks',catalog:tracksCatalog,
  kinds:[defineKind({kind:'tracks',render:tracks,look:{close:true,light:2.5},flat:drawNature,camera:{rig:'trail',calm:true},loopRestart:true})]})
export const rifts=definePack({key:'rift',label:'Spatial Rifts',catalog:riftCatalog,
  kinds:[defineKind({kind:'rift',render:rift,look:{light:13},flat:riftFlat,camera:{rig:'portal'},contacts:riftHits,defaults:{realm:1,depth:1,aperture:1}})]})
export const buffs=definePack({key:'empower',label:'Buffs & Auras',catalog:empowerCatalog,
  kinds:[defineKind({kind:'empower',render:empower,camera:{rig:'aura'}})]})
export const collections=[volleys,smoke,cataclysms,elements,blades,footprints,rifts,buffs]
