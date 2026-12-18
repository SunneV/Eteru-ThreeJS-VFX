import {defineKind,definePack} from '../../core/registry.js'
import {psycheScore} from './score.js'
import {forceContacts} from '../../shared/forceContacts.js'
import {psycheCatalog} from './catalog.js'

export default definePack({key:'psyche',label:'Psychic Force',search:{collection:true,reference:['Psychic Force','Telekinesis · Pressure','telekinesis psychic force'],theme:['shadows',1]},catalog:psycheCatalog,
  kinds:[defineKind({kind:'psyche',search:{taxonomy:{type:'shockwave',role:'attack',archetype:'vortex-gravity'}},contacts:forceContacts((s,tools)=>{if(s.script)psycheScore(s.script,tools)})})]})
