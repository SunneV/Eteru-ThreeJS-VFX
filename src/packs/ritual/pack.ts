import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from '../../shared/spellContacts.js'
import {ritualCatalog} from './catalog.js'

export default definePack({key:'ritual',label:'Grand Rituals',search:{collection:true,reference:['Grand Rituals','Incantations · Runes','ritual runes incantation'],theme:['arcane',1]},catalog:ritualCatalog,
  kinds:[defineKind({kind:'ritual',cueStarts:()=>[0,.185,.387,.627],search:{taxonomy:{type:'seal',role:'support',archetype:'rune-seal'}},contacts:spellContacts()})]})
