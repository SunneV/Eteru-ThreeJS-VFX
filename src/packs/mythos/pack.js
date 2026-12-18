import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from '../../shared/spellContacts.js'
import {mythosCatalog} from './catalog.js'

export default definePack({key:'mythos',label:'Arcane Summons',search:{collection:true,reference:['Arcane Summons','Summons · High Magic','summons magic'],theme:['heroes',2]},catalog:mythosCatalog,
  kinds:[defineKind({kind:'mythos',cueStarts:()=>[0,.155,.338,.579],search:{taxonomy:{type:'summon',role:'support',archetype:'vortex-gravity'}},contacts:spellContacts()})]})
