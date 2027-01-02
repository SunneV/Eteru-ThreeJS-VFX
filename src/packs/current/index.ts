import {current as baseCurrent,wetLens} from '../../shared/current/index.js'
import {firstHit,secondHit} from './catalog.js'
export {wetLens}
export function current(group,r){
  return baseCurrent(group,r,{firstHit,secondHit})
}
