import {spirit as baseSpirit} from '../../shared/spirit.js'
import {spiritMotif} from './motifs.js'
import {sanctuary} from './sanctuary.js'
import {gestureWindows} from './catalog.js'

export function spirit(group,r,extras?){
  if(r.motif==='feather-sanctuary')return sanctuary(group,r)
  return baseSpirit(group,r,extras,{windows:gestureWindows(r),motif:spiritMotif,main:true})
}
