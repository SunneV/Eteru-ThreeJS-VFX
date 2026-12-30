import {rootedLeader,umbrella} from './terraces.js'
import {woodland} from './pinewood.js'
import {turn} from './bough.js'

export {flagPine as windPine,scrub as mugo} from './pinewood.js'
export const scotsPine=g=>woodland(g,false)
export const blackPine=g=>woodland(g,true)

export function stonePine(g){
  const {between,spread,stage}=g
  const h=between(5.47,6.38),lean=spread(.38),twist=between(0,turn)
  const at=rootedLeader(g,[[0,-.048,0],[.17,h*.31,0],[lean,h*.63,.12],[lean+.07,h*.91,0],[lean,h,0]],
    .195+.056*stage,.065)
  umbrella(g,at,h,twist)
}
