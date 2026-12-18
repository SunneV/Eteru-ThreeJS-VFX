import {defineKind,definePack} from '../../core/registry.js'
import {tideContacts} from './contacts.js'
import {tide,tideCatalog} from './index.js'

export default definePack({key:'tide',label:'Ocean',catalog:tideCatalog,
  kinds:[defineKind({kind:'tide',render:tide,camera:{rig:'sea',calm:true},contacts:tideContacts})]})
