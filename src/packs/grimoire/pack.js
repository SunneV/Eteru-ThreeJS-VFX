import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from '../../shared/scoreContacts.js'
import {grimoireCatalog} from './catalog.js'

export default definePack({key:'grimoire',label:'Ancient Grimoire',search:{collection:true,reference:['Ancient Grimoire','Circles · Beam Arrays','grimoire beams magic'],theme:['arcane',0]},catalog:grimoireCatalog,
  kinds:[defineKind({kind:'grimoire',cueStarts:()=>[0,.088,.29,.505],search:{taxonomy:{type:'seal',role:'support',archetype:'rune-seal'}},contacts:scoreContacts})]})
