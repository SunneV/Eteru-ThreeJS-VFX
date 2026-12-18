import {defineKind,definePack} from '../../core/registry.js'
import {forceContacts} from '../../shared/forceContacts.js'
import {frontierScore} from '../../shared/forceScore.js'
import {frontierCatalog} from './catalog.js'

const frontierContacts=forceContacts((s,tools)=>frontierScore(s.variant??s.id-3001,tools))

export default definePack({key:'frontier',label:'Vanguard Combat',search:{collection:true,reference:['Vanguard Combat','Momentum · Heavy Strikes','impact momentum'],theme:['sieges',2]},catalog:frontierCatalog,
  kinds:[defineKind({kind:'frontier',score:{layered:true},search:{taxonomy:{type:'impact',role:'attack',archetype:'shockwave-ground'}},contacts:frontierContacts})]})
