import {variationPlan,varyStage} from '../../../core/choreography/variation.js'
import {records} from './list.js'

export {frame} from '../../../core/choreography/variation.js'

export function planOf(name,salt){
  const {seed}=records.find(r=>r.form===name)
  return variationPlan(seed,salt,{size:[.86,1.14],path:[.77,1.23]})
}

export function instance(stage,plan){
  return varyStage(stage,plan(stage.recipe.seed))
}
