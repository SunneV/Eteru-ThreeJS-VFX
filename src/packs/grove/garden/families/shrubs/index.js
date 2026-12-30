import {forsythia,spirea,wildRose} from './arches.js'
import {barberry,dogwood,hazel,ninebark} from './copse.js'
import {boxwood,holly,juniper,yew} from './evergreens.js'
import {heather,lavender} from './heath.js'
import {azalea,hydrangea,lilac} from './trusses.js'

const growers={
  hazel,juniper,yew,boxwood,barberry,holly,ninebark,dogwood,
  hydrangea,azalea,lilac,forsythia,wildRose,spirea,lavender,heather
}

export function grow(g){
  growers[g.key](g)
}
