import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from './contacts.js'
import {mythos,mythosCatalog} from './index.js'

export default definePack({key:'mythos',label:'Arcane Summons',catalog:mythosCatalog,
  kinds:[defineKind({kind:'mythos',render:mythos,camera:{rig:'force'},contacts:spellContacts()})]})
