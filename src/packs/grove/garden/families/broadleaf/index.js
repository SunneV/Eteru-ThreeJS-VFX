import {mulberry32} from '../../../../../core/rng.js'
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
  if(g.refined!==true)return growers[g.key](g)
  // Keep the architecture stream independent of the number of brush marks.
  const brush=mulberry32(g.seed^0xb54cda56),detail=mulberry32(g.seed^0x7f4a7c15)
  const cloud=(at,[x,y,z],o={})=>{
    const {shade=0,tilt=0}=o
    const span=.88+.22*brush(),depth=.86+.23*brush()
    const radii=[x*span,y*(.86+.25*brush()),z*depth]
    return g.cloud(at,radii,{...o,openCore:true,tilt:tilt+(brush()-.5)*.25,shade:shade+(brush()-.5)*.17})
  }
  growers[g.key]({...g,cloud,detail})
}
