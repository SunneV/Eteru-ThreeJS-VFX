import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {psyche} from './index.js'

export default definePackRuntime({key:'psyche',kinds:[defineRuntime({kind:'psyche',render:psyche,camera:{rig:'force'}})]})
