import {runtimeOf} from '../../core/registry.js'
export {crownPlan as plan} from '../../core/formKit/grove.js'

// Keep the grove's renderer and shared clock. The same form also selects
// the corresponding set of branches for the pack's camera and cutaway.
export default function layeredCrown(group,recipe){
  return runtimeOf('grove').render(group,recipe)
}
