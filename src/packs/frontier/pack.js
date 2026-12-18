import {defineKind,definePack} from '../../core/registry.js'
import {frontierContacts} from './contacts.js'
import {frontier,frontierCatalog} from './index.js'

export default definePack({key:'frontier',label:'Vanguard Combat',search:{collection:true,reference:['Vanguard Combat','Momentum · Heavy Strikes','impact momentum'],theme:['sieges',2]},catalog:frontierCatalog,
  kinds:[defineKind({kind:'frontier',render:frontier,score:{layered:true},camera:{rig:'force'},contacts:frontierContacts})]})
