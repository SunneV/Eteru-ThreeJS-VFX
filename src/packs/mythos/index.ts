import {mythos as baseMythos} from '../../shared/mythos.js'
import {mythosCatalog} from './catalog.js'

export function mythos(group,r){
  return baseMythos(group,r,{fallback:mythosCatalog})
}
