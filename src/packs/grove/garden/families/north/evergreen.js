import {platforms,rootedLeader} from './terraces.js'
import {turn} from './bough.js'

export {column as cypress,groveOlive as olive} from './mediterranean.js'

export function cedar(g){
  const {spread,between,stage}=g,h=between(6.7,7.8),b=spread(.72)
  const at=rootedLeader(g,[[0,-.04,0],[.21,h*.26,.03],[b,h*.55,.21],[b*.68,h*.83,.06],[b,h,0]],
    .22+stage*.064,.04)
  platforms(g,at,h,between(0,turn))
}
