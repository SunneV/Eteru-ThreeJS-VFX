import {defineKind,definePack} from '../../core/registry.js'
import {prismScore} from './score.js'
import {forceContacts} from '../../shared/forceContacts.js'
import {prismCatalog} from './catalog.js'

export default definePack({key:'prism',label:'Neon Geometry',search:{collection:true,reference:['Neon Geometry','Prisms · Faceted Burst','neon geometry prism'],theme:['elements',2]},catalog:prismCatalog,
  kinds:[defineKind({kind:'prism',search:{taxonomy:{type:'crystal',role:'attack',archetype:'debris-fracture'}},contacts:forceContacts((s,tools)=>{if(s.script)prismScore(s.script,tools)})})]})
