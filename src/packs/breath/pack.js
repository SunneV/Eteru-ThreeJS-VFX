import {defineKind,definePack} from '../../core/registry.js'
import {breath,breathCatalog,spiritContacts} from './index.js'

export default definePack({key:'breath',label:'Elemental Swordplay',search:{collection:true,reference:['Elemental Swordplay','Fluid Cuts · Forms','swordplay forms water fire'],theme:['blades',1]},catalog:breathCatalog,
  kinds:[defineKind({kind:'breath',render:breath,controls:{measure:'sweep'},camera:{rig:'edge',shot:'track'},contacts:spiritContacts})]})
