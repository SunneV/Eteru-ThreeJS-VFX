import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {rail} from '../../core/choreography/camera.js'
import {recordOf,records} from './list.js'
import {play} from '../../core/choreography/stage.js'
import * as optics from './optics/forms.js'
import * as cuts from './cuts/forms.js'
import * as elements from './elements/forms.js'
import * as matter from './matter/forms.js'

export const forms={...optics,...cuts,...elements,...matter}
function render(group,recipe){
  const record=recordOf(recipe)
  return play(group,recipe,record,forms[record.form].default)
}

export default definePackRuntime({key:'refraction',kinds:[
  defineRuntime({kind:'refraction',render,camera:rail(records,forms),look:{light:6,glow:2},loopRestart:true})
]})
