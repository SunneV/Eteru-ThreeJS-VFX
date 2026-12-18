import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from './contacts.js'
import {spirit,spiritCatalog} from './index.js'

export default definePack({key:'spirit',label:'Spirit Arts',search:{collection:true,reference:['Spirit Blades','Calligraphy · Swordplay','spirit blade calligraphy'],theme:['blades',0]},catalog:spiritCatalog,
  kinds:[defineKind({kind:'spirit',render:spirit,controls:{measure:'sweep'},camera:{rig:'edge'},contacts:spiritContacts})]})
