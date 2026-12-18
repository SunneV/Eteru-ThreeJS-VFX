import {defineKind,definePack} from '../../core/registry.js'
import {grimoire,grimoireCatalog,scoreContacts} from './index.js'

export default definePack({key:'grimoire',label:'Ancient Grimoire',catalog:grimoireCatalog,
  kinds:[defineKind({kind:'grimoire',render:grimoire,camera:{rig:'seal'},contacts:scoreContacts})]})
