import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {frontier} from './index.js'

export default definePackRuntime({key:'frontier',kinds:[defineRuntime({kind:'frontier',render:frontier,camera:{rig:'force'}})]})
