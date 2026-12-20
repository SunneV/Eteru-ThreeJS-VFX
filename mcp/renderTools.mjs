import {compareTools,createCompareHandlers} from './compare.mjs'
import {shaderTool,shaderHandler} from './shader.mjs'
import {performanceTools,createPerformanceHandlers} from './performance.mjs'
import {reviewTool,reviewHandler} from './review.mjs'
import {videoTool,videoHandler} from './video.mjs'

// Rendering features share the lazy renderer and never start a browser
// while enumerating schemas or handling catalog-only requests.
export function renderTools(combatSchema){
  return [...compareTools,shaderTool,...performanceTools,reviewTool,videoTool(combatSchema)]
}

export function renderHandlers(deps){
  return {
    ...createCompareHandlers(deps),
    ...createPerformanceHandlers(deps),
    vfx_shader:shaderHandler(deps),
    vfx_review:reviewHandler(deps),
    vfx_video:videoHandler(deps)
  }
}
