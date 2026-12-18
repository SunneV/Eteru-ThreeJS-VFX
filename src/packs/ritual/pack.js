import {defineKind,definePack} from '../../core/registry.js'
import {ritual,ritualCatalog,spellContacts} from './index.js'

export default definePack({key:'ritual',label:'Grand Rituals',search:{collection:true,reference:['Grand Rituals','Incantations · Runes','ritual runes incantation'],theme:['arcane',1]},catalog:ritualCatalog,
  kinds:[defineKind({kind:'ritual',render:ritual,cueStarts:()=>[0,.185,.387,.627],camera:{rig:'sigil',shot:'rise'},contacts:spellContacts()})]})
