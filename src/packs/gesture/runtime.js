import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {gesture} from './renderer.js'

export default definePackRuntime({key:'gesture',kinds:[defineRuntime({kind:'gesture',render:gesture,camera:{rig:'edge'}})]})
