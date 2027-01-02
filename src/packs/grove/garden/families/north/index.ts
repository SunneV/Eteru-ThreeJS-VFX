import {blackPine,mugo,scotsPine,stonePine,windPine} from './pines.js'
import {spire} from './spire.js'
import {pendulous} from './pendulous.js'
import {cedar,cypress,olive} from './evergreen.js'

const growers={scotsPine,blackPine,stonePine,mugo,spruce:spire,blueSpruce:spire,fir:spire,larch:spire,
  willow:pendulous,youngii:pendulous,weepingLarch:pendulous,weepingBeech:pendulous,cedar,cypress,olive,windPine}

export function grow(g){
  growers[g.key](g)
}
