import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from '../celestia/contacts.js'
import {umbra,umbraCatalog} from './index.js'

export default definePack({key:'umbra',label:'Shadow Monarch',catalog:umbraCatalog,
  kinds:[defineKind({kind:'umbra',render:umbra,contacts:scoreContacts})]})
