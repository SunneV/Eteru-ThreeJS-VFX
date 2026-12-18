import {defineKind,definePack} from '../../core/registry.js'
import {ritual,ritualCatalog,spellContacts} from './index.js'

export default definePack({key:'ritual',label:'Grand Rituals',catalog:ritualCatalog,
  kinds:[defineKind({kind:'ritual',render:ritual,camera:{rig:'sigil',shot:'rise'},contacts:spellContacts()})]})
