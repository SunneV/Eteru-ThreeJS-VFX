import {ritualCatalog} from './catalog.js'
import {mythos} from '../../shared/mythos.js'

export function ritual(group,r){
  if(!r.score)r={...r,score:ritualCatalog()[r.variant||0].score}
  // The number of spokes, counter-rotation and rune alphabet are stable
  // per incantation, even when its particle seed or LOD changes.
  const variant=r.variant??0
  return mythos(group,{...r,inscription:[
    5+variant%5,(variant%2?1:-1)*(.18+.056*(variant%6)),Math.floor(variant/5)
  ]},{culture:2})
}
