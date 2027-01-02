import {flamboyant,mangrove} from './canopy.js'
import {acacia,baobab} from './drylands.js'
import {bamboo,banana} from './groves.js'
import {bismarckia,chamaerops,livistona,washingtonia} from './palmate.js'
import {areca,bottle,coconut,date} from './pinnate.js'
import {araucaria,dragonTree} from './spires.js'

const growers={
  coconut,date,washingtonia,bismarckia,chamaerops,bottle,areca,livistona,
  baobab,acacia,araucaria,banana,bamboo,mangrove,dragonTree,flamboyant
}

export function grow(g){
  if(!Object.hasOwn(growers,g.key))throw new RangeError('Unknown tropical plant '+g.key)
  growers[g.key](g)
}
