import {createActor,actorSolver} from './actors/index.js'
import {createActionPreview} from './actors/preview.js'
import {actionPlan,previewSettings} from './api/actions.js'
import {createStage as createStagePreset} from './stage/index.js'
import {registerSceneProviders} from './engine/scene.js'

// Register the same providers for the browser editor and headless captures.
export function setupSceneProviders(){
  registerSceneProviders({previewSettings,createActor,createStage:createStagePreset,actorSolver,planActorBinding:actionPlan,createActionPreview})
}
