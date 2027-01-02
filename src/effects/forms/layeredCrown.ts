import {runtimeOf} from '../../core/registry.js'
export {crownPlan as plan} from '../../core/formKit/grove.js'

// Saved gardens and new presets share the same renderer and wind clock.
export default function layeredCrown(group,recipe){
  return runtimeOf('grove').render(group,recipe)
}
