import {chestnut,linden} from './avenue.js'
import {beech,oak} from './forest.js'
import {ash,maple} from './forks.js'
import {apple,pear} from './fruit.js'
import {magnolia} from './magnolia.js'
import {japaneseMaple} from './momiji.js'
import {cherryPlum,sakura} from './prunus.js'
import {laburnum,wisteria} from './racemes.js'
import {birch,poplar} from './slender.js'

const growers={oak,beech,birch,linden,maple,poplar,ash,chestnut,
  sakura,apple,pear,magnolia,cherryPlum,wisteria,laburnum,japaneseMaple}

export function grow(g){
  growers[g.key](g)
}
