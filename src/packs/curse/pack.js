import {defineKind,definePack} from '../../core/registry.js'
import {curse,curseCatalog,spiritContacts} from './index.js'

export default definePack({key:'curse',label:'Cursed Seals',catalog:curseCatalog,
  kinds:[defineKind({kind:'curse',render:curse,camera:{rig:'orbit'},contacts:spiritContacts})]})
