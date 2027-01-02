import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from '../../shared/spiritContacts.js'
import {breathCatalog} from './catalog.js'

export default definePack({key:'breath',label:'Elemental Swordplay',search:{collection:true,reference:['Elemental Swordplay','Fluid Cuts · Forms','swordplay forms water fire'],theme:['blades',1]},catalog:breathCatalog,
  kinds:[defineKind({kind:'breath',controls:{measure:'sweep'},search:{taxonomy:{type:'slash',role:'attack',archetype:'slash-blade'}},contacts:spiritContacts})]})
