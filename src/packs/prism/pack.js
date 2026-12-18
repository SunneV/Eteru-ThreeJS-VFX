import {defineKind,definePack} from '../../core/registry.js'
import {prismScore} from './score.js'
import {prism,prismCatalog,forceContacts} from './index.js'

export default definePack({key:'prism',label:'Neon Geometry',search:{collection:true,reference:['Neon Geometry','Prisms · Faceted Burst','neon geometry prism'],theme:['elements',2]},catalog:prismCatalog,
  kinds:[defineKind({kind:'prism',render:prism,camera:{rig:'crystal'},contacts:forceContacts((s,tools)=>{if(s.script)prismScore(s.script,tools)})})]})
