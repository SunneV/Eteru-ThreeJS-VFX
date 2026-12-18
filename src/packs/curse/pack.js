import {defineKind,definePack} from '../../core/registry.js'
import {curse,curseCatalog,spiritContacts} from './index.js'

export default definePack({key:'curse',label:'Cursed Seals',search:{collection:true,reference:['Cursed Seals','Dark Sigils · Domains','cursed energy dark domain'],theme:['shadows',0]},catalog:curseCatalog,
  kinds:[defineKind({kind:'curse',render:curse,camera:{rig:'orbit'},contacts:spiritContacts})]})
