import {scores} from './scores.js'
import {theatre} from './choreography.js'
import * as spoonwing from './spoonwing/stage.js'
import * as hawkmoth from './hawkmoth/stage.js'
import * as mayfly from './mayfly/stage.js'
import * as termite from './termite/stage.js'

const directors={spoonwing,hawkmoth,mayfly,termite}
export const stages=Object.fromEntries(scores.map(score=>{
  const {motion,build}=directors[score.form]
  return [score.form,theatre(score,motion,build)]
}))
