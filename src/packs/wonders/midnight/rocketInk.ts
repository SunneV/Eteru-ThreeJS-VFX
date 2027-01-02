import {letters} from '../../../shared/writing/ink.js'
import {lens} from '../../../shared/writing/tones.js'
import {air,page,PEN} from './rocketPage.js'
import {WISH} from './timing.js'

// The letters of a rocket: living fire on a page that turns to the eye, with a
// far side for depth.
export function ink(w,strokes){
  letters(w,strokes,{page:air,light:page+lens,sides:w.detail.pick(2,2,1),start:WISH.blow,nib:PEN/2})
}
