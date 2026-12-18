import {defineKind,definePack} from '../../core/registry.js'
import {cueContacts} from '../biome/contacts.js'
import {duel,duelCatalog} from './index.js'

const contacts=cueContacts({lead:(s,cues,direction,mass)=>direction(.444,'impact',mass*(/[hab]/.test(s.arms)?.92:.63),.24,s.tilt||0)})

export default definePack({key:'duel',label:'Spellblade Duels',catalog:duelCatalog,
  kinds:[defineKind({kind:'duel',render:duel,contacts})]})
