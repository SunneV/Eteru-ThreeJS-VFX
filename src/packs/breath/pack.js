import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from '../spirit/contacts.js'
import {breath,breathCatalog} from './index.js'

export default definePack({key:'breath',label:'Elemental Swordplay',catalog:breathCatalog,
  kinds:[defineKind({kind:'breath',render:breath,contacts:spiritContacts})]})
