import {defineKind,definePack} from '../../core/registry.js'
import {biome,biomeCatalog} from './index.js'

export default definePack({key:'biome',label:'Living Biomes',catalog:biomeCatalog,
  kinds:[defineKind({kind:'biome',render:biome})]})
