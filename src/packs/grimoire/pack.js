import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from '../celestia/contacts.js'
import {grimoire,grimoireCatalog} from './index.js'

export default definePack({key:'grimoire',label:'Ancient Grimoire',catalog:grimoireCatalog,
  kinds:[defineKind({kind:'grimoire',render:grimoire,contacts:scoreContacts})]})
