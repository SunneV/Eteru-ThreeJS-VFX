import {defineKind,definePack} from '../../core/registry.js'
import {gateContacts} from './contacts.js'
import {babylon,babylonCatalog} from './index.js'

export default definePack({key:'babylon',label:'Astral Arsenal',catalog:babylonCatalog,
  kinds:[defineKind({kind:'babylon',render:babylon,camera:{rig:'formation',shot:'rise'},contacts:gateContacts})]})
