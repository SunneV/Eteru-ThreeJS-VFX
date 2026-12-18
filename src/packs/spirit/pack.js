import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from '../../shared/spiritContacts.js'
import {spiritCatalog} from './catalog.js'

export default definePack({key:'spirit',label:'Spirit Arts',search:{collection:true,reference:['Spirit Blades','Calligraphy · Swordplay','spirit blade calligraphy'],theme:['blades',0]},catalog:spiritCatalog,
  kinds:[defineKind({kind:'spirit',controls:{measure:'sweep'},search:{taxonomy:{type:'slash',role:'attack',archetype:'slash-blade'}},contacts:spiritContacts})]})
