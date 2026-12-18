import {defineKind,definePack} from '../../core/registry.js'
import {duel,duelCatalog} from './index.js'

export default definePack({key:'duel',label:'Spellblade Duels',catalog:duelCatalog,
  kinds:[defineKind({kind:'duel',render:duel})]})
