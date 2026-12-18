import {defineKind,definePack} from '../../core/registry.js'
import {gateContacts} from './contacts.js'
import {babylon,babylonCatalog} from './index.js'

export default definePack({key:'babylon',label:'Astral Arsenal',search:{collection:true,reference:['Astral Arsenal','Golden Gates · Blade Rain','golden arsenal portals blades'],theme:['sieges',1]},catalog:babylonCatalog,
  kinds:[defineKind({kind:'babylon',render:babylon,cueStarts:()=>[0,.18,.526,.8],camera:{rig:'formation',shot:'rise'},contacts:gateContacts})]})
