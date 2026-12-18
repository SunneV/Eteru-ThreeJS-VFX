import {defineKind,definePack} from '../../core/registry.js'
import {biomeContacts} from './contacts.js'
import {biome,biomeCatalog} from './index.js'

export default definePack({key:'biome',label:'Living Biomes',search:{collection:true,reference:['Living Biomes','Elements · Bioluminescence','elements bioluminescence'],theme:['elements',0]},catalog:biomeCatalog,
  kinds:[defineKind({kind:'biome',render:biome,camera:{rig:'growth'},contacts:biomeContacts})]})
