import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from '../../shared/spiritContacts.js'
import {curseCatalog} from './catalog.js'

export default definePack({key:'curse',label:'Cursed Seals',search:{collection:true,reference:['Cursed Seals','Dark Sigils · Domains','cursed energy dark domain'],theme:['shadows',0]},catalog:curseCatalog,
  kinds:[defineKind({kind:'curse',search:{taxonomy:{type:'seal',role:'support',archetype:'rune-seal'}},contacts:spiritContacts})]})
