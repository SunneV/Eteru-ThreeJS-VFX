import {spirit as baseSpirit} from '../../shared/spirit.js'
import {spiritMotif} from './motifs.js'
import {gestureWindows} from './catalog.js'

export function spirit(group,r,extras){
  return baseSpirit(group,r,extras,{windows:gestureWindows(r),motif:spiritMotif,main:true})
}
