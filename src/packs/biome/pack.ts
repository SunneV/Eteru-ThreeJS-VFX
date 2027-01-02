import {defineKind,definePack} from '../../core/registry.js'
import {cueContacts} from '../../shared/cueContacts.js'
import {biomeCatalog} from './catalog.js'

const biomeContacts=cueContacts({quiet:[2901,2904,2907,2908,2910,2920,2921,2923,2927,2929,2940,2954,2970,2974,2975,2976,2977,2979,2981,2987,2993,2996,3000]})

export default definePack({key:'biome',label:'Living Biomes',search:{collection:true,reference:['Living Biomes','Elements · Bioluminescence','elements bioluminescence'],theme:['elements',0]},catalog:biomeCatalog,
  kinds:[defineKind({kind:'biome',search:{taxonomy:{type:'growth',role:'environment',archetype:'aura-trail'}},contacts:biomeContacts})]})
