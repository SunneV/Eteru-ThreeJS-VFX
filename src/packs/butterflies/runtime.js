import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {rail} from '../../core/choreography/camera.js'
import {records} from './list.js'
import {flightPlan,setting} from './stage.js'
import * as scenes from './scenes.js'

export const forms=Object.fromEntries(records.map((record,i)=>[
  record.form,{world:scenes[record.form],plan:flightPlan(record,i)}
]))

function render(group,recipe){
  const record=records[recipe.variant]??records[0]
  return setting(group,recipe,record,forms[record.form])
}

export default definePackRuntime({key:'butterflies',kinds:[
  defineRuntime({kind:'butterflies',render,camera:rail(records,forms),look:{light:6,glow:2},loopRestart:true})
]})
