import {celestia as baseCelestia} from '../../shared/celestia.js'
import {celestiaCatalog} from './catalog.js'

export function celestia(group,r,extension){
  return baseCelestia(group,r,extension,{fallback:celestiaCatalog})
}
