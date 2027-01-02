import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {rail} from '../../core/choreography/camera.js'
import {play} from '../../core/choreography/stage.js'
import {varyStage} from '../../core/choreography/variation.js'
import {records} from './list.js'
import * as honeybee from './bee/stage.js'
import * as ladybird from './ladybird/stage.js'
import * as hornet from './hornet/stage.js'
import * as grasshopper from './grasshopper/stage.js'
import {stages as apids} from './apids/stages.js'
import {stages as beetles} from './beetles/stages.js'
import {stages as wasps} from './wasps/stages.js'
import {stages as veils} from './veils/stages.js'
import {stages as mimics} from './mimics/stages.js'
import {stages as silks} from './silks/stages.js'
import {stages as burrows} from './burrows/stages.js'
import {stages as spinners} from './spinners/stages.js'
import {stages as brooks} from './brooks/stages.js'

export const forms={honeybee,ladybird,hornet,grasshopper,...apids,...beetles,...wasps,...veils,
  ...mimics,...silks,...burrows,...spinners,...brooks}

function render(group,recipe){
  const record=records[recipe.variant]??records[0],form=forms[record.form]
  const state=recipe.lod==='auto'?{...recipe,lod:0}:recipe
  return play(group,state,record,stage=>form.default(varyStage(stage,form.plan(recipe.seed))))
}

export default definePackRuntime({key:'insects',kinds:[
  defineRuntime({kind:'insects',render,camera:rail(records,forms),look:{light:4,glow:1.3},loopRestart:true})
]})
