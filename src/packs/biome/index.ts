import {biome as baseBiome} from '../../shared/biome.js'
import {biomeCatalog} from './catalog.js'

export function biome(group,r){
  return baseBiome(group,r,{fallback:biomeCatalog})
}
