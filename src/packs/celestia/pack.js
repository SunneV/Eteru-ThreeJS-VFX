import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from './contacts.js'
import {celestia,celestiaCatalog} from './index.js'

export default definePack({key:'celestia',label:'Celestial Wings',catalog:celestiaCatalog,
  kinds:[defineKind({kind:'celestia',render:celestia,camera:{rig:'aura'},contacts:scoreContacts})]})
