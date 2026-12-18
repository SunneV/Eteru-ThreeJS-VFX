import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {spirit} from './index.js'

export default definePackRuntime({key:'spirit',kinds:[defineRuntime({kind:'spirit',render:spirit,camera:{rig:'edge'}})]})
