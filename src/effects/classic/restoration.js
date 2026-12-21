import {skyfall} from './skyfall.js'
import {airflow} from './airflow.js'
import {current} from '../../shared/current/index.js'
import {tracks} from '../collections/tracks.js'
import {hearth} from '../../shared/kiln/hearth.js'
import {legacyAureole} from '../../shared/aureole/index.js'
import {lotus} from './lotus.js'

// form × 10 + substrate in the anatomy atlas. Keep the original duration,
// palette and seed of a saved project, even when it predates the atlas.
const upgrades=new Map(Object.entries({
  meteor:r=>r.classicMeteor?null:skyfall,
  wind:()=>airflow,
  steps:r=>r.trackVariant==null?null:renderTrack,
  vortex:r=>r.waterVortex?renderWhirlpool:null,
  flame:r=>r.classicFlame?null:renderHearth,
  shield:r=>r.aureoleWard?legacyAureole:null,
  heal:r=>r.lotusBloom?lotus:null
}))
function renderTrack(group,recipe){return tracks(group,{...recipe,variant:recipe.trackVariant})}
function renderWhirlpool(group,recipe){return current(group,{...recipe,variant:2})}
function renderHearth(group,recipe){return hearth(group,recipe,true)}

export function updatedRecipe(recipe){
  return recipe.mod?null:upgrades.get(recipe.kind)?.(recipe)??null
}
