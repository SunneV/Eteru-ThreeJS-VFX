// Heavy runtime composition root: renderers, 2D painters, camera rigs and lights.
import './kinds.js'
import './blocks/runtime.js'
import {registerForm,registerRuntime} from './core/registry.js'
import * as forms from './effects/formRuntime.js'
import {familyRuntimes} from './effects/runtime.js'
import {packRuntimes} from './packs/runtime.js'

for(const [name,build] of Object.entries(forms))registerForm(name,build)
registerRuntime(...familyRuntimes,...packRuntimes)
