import {anchors} from './anchors.js'
import {ledge,verge} from './ledge.js'
import {cascadeJuniper,ledgePine,mountainCedar,seaCypress} from './needles.js'
import {cragOak,ledgeCherry,precipiceMaple,riftBirch} from './broadleaf.js'

const forms={
  ledgePine:[ledgePine,3.26,.39],cascadeJuniper:[cascadeJuniper,4.67,.31],
  cragOak:[cragOak,3.74,.56],precipiceMaple:[precipiceMaple,3.48,.29],
  riftBirch:[riftBirch,3.38,.29],seaCypress:[seaCypress,3.11,.34],
  ledgeCherry:[ledgeCherry,4.39,.38],mountainCedar:[mountainCedar,3.84,.39]
}

export function grow(g){
  const [grower,h,r]=forms[g.key]
  const cliff=ledge(g,h)
  const anchor=grower(g,cliff.at)
  anchors(g,cliff.top,anchor,r)
  verge(g,cliff)
}
