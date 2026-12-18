// Heavy runtime composition root: renderers, 2D painters, camera rigs and lights.
import './kinds.js'
import './blocks/runtime.js'
import {registerRuntime} from './core/registry.js'
import {familyRuntimes} from './effects/runtime.js'
import {packRuntimes} from './packs/runtime.js'

registerRuntime(...familyRuntimes,...packRuntimes)
