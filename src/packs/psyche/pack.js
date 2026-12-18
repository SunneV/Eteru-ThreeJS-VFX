import {defineKind,definePack} from '../../core/registry.js'
import {psycheScore} from './score.js'
import {psyche,psycheCatalog,forceContacts} from './index.js'

export default definePack({key:'psyche',label:'Psychic Force',catalog:psycheCatalog,
  kinds:[defineKind({kind:'psyche',render:psyche,camera:{rig:'force'},contacts:forceContacts((s,tools)=>{if(s.script)psycheScore(s.script,tools)})})]})
