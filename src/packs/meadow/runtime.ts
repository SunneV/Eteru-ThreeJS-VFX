import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {rail} from '../../core/choreography/camera.js'
import {play} from '../../core/choreography/stage.js'
import {varyStage} from '../../core/choreography/variation.js'
import {records} from './list.js'
import * as cornflower from './cornflower.js'
import * as dewleaf from './dewleaf.js'

export const forms={cornflower,dewleaf}
function render(group,recipe){
  const record=records[recipe.variant]??records[0],form=forms[record.form]
  const state=recipe.lod==='auto'?{...recipe,lod:0}:recipe
  return play(group,state,record,stage=>form.default(varyStage(stage,form.plan(recipe.seed))))
}

export default definePackRuntime({key:'meadow',kinds:[
  defineRuntime({kind:'meadow',render,camera:rail(records,forms),look:{light:4,glow:1.15},loopRestart:true})
]})
