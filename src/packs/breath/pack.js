import {defineKind,definePack} from '../../core/registry.js'
import {breath,breathCatalog,spiritContacts} from './index.js'

export default definePack({key:'breath',label:'Elemental Swordplay',catalog:breathCatalog,
  kinds:[defineKind({kind:'breath',render:breath,camera:{rig:'edge',shot:'track'},contacts:spiritContacts})]})
