import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from './contacts.js'
import {spirit,spiritCatalog} from './index.js'

export default definePack({key:'spirit',label:'Spirit Arts',catalog:spiritCatalog,
  kinds:[defineKind({kind:'spirit',render:spirit,camera:{rig:'edge'},contacts:spiritContacts})]})
