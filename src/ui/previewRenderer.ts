import {t} from '../i18n/runtime.js'
import {createStage} from '../engine/scene.js'

// Probe the actual canvas. WebGL can be unavailable even when the browser
// exposes WebGL2RenderingContext or the main viewport already has a context.
export function createPreviewStage(canvas,state,makeStage=createStage){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  return gl?makeStage(canvas,state):null
}

export function createReviewStage(canvas,state){
  const stage=createPreviewStage(canvas,state)
  if(!stage)throw Error(t('navigation.webGl2IsUnavailable'))
  return stage
}
