import {defineKind,definePack} from '../../core/registry.js'
import {forceContacts} from '../frontier/contacts.js'
import {psycheScore} from './score.js'
import {psyche,psycheCatalog} from './index.js'

export default definePack({key:'psyche',label:'Psychic Force',catalog:psycheCatalog,
  kinds:[defineKind({kind:'psyche',render:psyche,contacts:forceContacts((s,tools)=>{if(s.script)psycheScore(s.script,tools)})})]})
