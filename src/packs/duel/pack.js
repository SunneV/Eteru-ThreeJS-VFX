import {defineKind,definePack} from '../../core/registry.js'
import {cueContacts} from '../../shared/cueContacts.js'
import {duelCatalog} from './catalog.js'

const contacts=cueContacts({lead:(s,cues,direction,mass)=>direction(.444,'impact',mass*(/[hab]/.test(s.arms)?.92:.63),.24,s.tilt||0)})

export default definePack({key:'duel',label:'Spellblade Duels',search:{collection:true,reference:['Spellblade Duels','Fencing · Elemental Clashes','fencing duel sword magic'],theme:['blades',2]},catalog:duelCatalog,
  kinds:[defineKind({kind:'duel',search:{taxonomy:{type:'slash',role:'attack',archetype:'slash-blade'}},contacts})]})
