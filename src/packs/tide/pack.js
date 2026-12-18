import {defineKind,definePack} from '../../core/registry.js'
import {tideContacts} from './contacts.js'
import {tideCatalog} from './catalog.js'

export default definePack({key:'tide',label:'Ocean',catalog:tideCatalog,
  kinds:[defineKind({kind:'tide',controls:{measure:'water'},search:{families:['fluids']},contacts:tideContacts})]})
