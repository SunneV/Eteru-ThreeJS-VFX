import {countries} from '../../../shared/flags/countries.js'
import {flagOfSparks} from '../../../shared/flags/sparks.js'
import {dice} from '../../../core/formKit/index.js'
import {air} from './rocketPage.js'
import {HIGH,WISH} from './timing.js'

// The flag of the country over its greeting. Its sparks are stars of the same
// blow. The greeting makes room for it: it stands lower and is never higher
// than ROOM.
export const LOWER=1.2,ROOM=2.75
const GAP=.74,LONG=4.41,TALL=2.66,DEEP=.34,LEAN=.13,STANDS=.46,OVER=.12
// How its sparks find their place: 0 in ribbons that wind in, 2 behind two
// comets that sew it row by row. How it ends: 0 from its free end, 2 from
// below. A white field that starts as a ball burns out to one white spot, so
// these two flags are always sewn.
const white=['ja','ko']
const waysOf=(code,seed)=>{const own=dice(seed,7),forming=own.int(0,1)*2;return {own,forming:white.includes(code)?2:forming,ending:own.int(0,1)*2}}
// Left edge, middle, length and height. `high`: half the greeting under it.
const bannerOf=high=>[-2.02,HIGH-LOWER+high+GAP+TALL/2,LONG,TALL]
export function flag(w,code,high,seed){
  const {detail}=w,{own,forming,ending}=waysOf(code,seed),[left,middle]=bannerOf(high)
  flagOfSparks(w,{code:countries.includes(code)?code:'en',facing:air,many:detail.pick(1850,980,code==='us'?760:480),trails:detail.pick(560,280,120),rows:detail.pick(9,6,4),steps:detail.pick(8,7,6),
    long:LONG,tall:TALL,pole:[left,middle,DEEP],turn:LEAN,torn:w.crowd(90,16),
    wind:[own.range(.25,.5),WISH.written+own.range(.05,.4),-9,1.5],folds:[own.range(2.3,2.75),own.range(.7,1.2),own.sign(),.35],
    when:[WISH.blow,STANDS,WISH.fall+.14,ending?.40:.38],ways:[forming,ending,w.uniforms.low.value,1.6],staff:[-TALL/2-OVER,TALL/2+OVER],heart:[0,HIGH+.3,0],order:7})
}
