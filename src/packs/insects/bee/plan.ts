import {dice} from '../../../core/formKit/recipe.js'
import {honeybee} from './score.js'

export function plan(seed){
  const rng=dice(seed,917)
  return {
    count:rng.int(...honeybee.seed.count as Parameters<typeof rng.int>),layout:rng.int(0,honeybee.seed.layout-1),
    direction:rng.sign(),size:rng.range(.94,1.055),path:rng.range(.84,1.14),
    rhythm:rng.range(.91,1.09),pattern:rng.range(0,40),load:rng.range(.66,1),
    span:rng.range(.94,1.08),waist:rng.range(.92,1.08),bias:rng.range(-.085,.085)
  }
}
