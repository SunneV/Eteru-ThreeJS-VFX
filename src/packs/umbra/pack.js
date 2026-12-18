import {defineKind,definePack} from '../../core/registry.js'
import {umbra,umbraCatalog,scoreContacts} from './index.js'

export default definePack({key:'umbra',label:'Shadow Monarch',catalog:umbraCatalog,
  kinds:[defineKind({kind:'umbra',render:umbra,camera:{rig:'seal'},contacts:scoreContacts})]})
