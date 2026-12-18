import {defineKind,definePack} from '../../core/registry.js'
import {forceContacts} from '../frontier/contacts.js'
import {prismScore} from './score.js'
import {prism,prismCatalog} from './index.js'

export default definePack({key:'prism',label:'Neon Geometry',catalog:prismCatalog,
  kinds:[defineKind({kind:'prism',render:prism,contacts:forceContacts((s,tools)=>{if(s.script)prismScore(s.script,tools)})})]})
