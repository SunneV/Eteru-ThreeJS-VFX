import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from '../mythos/contacts.js'
import {ritual,ritualCatalog} from './index.js'

export default definePack({key:'ritual',label:'Grand Rituals',catalog:ritualCatalog,
  kinds:[defineKind({kind:'ritual',render:ritual,contacts:spellContacts()})]})
