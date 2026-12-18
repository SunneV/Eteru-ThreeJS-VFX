import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {prism} from './index.js'

export default definePackRuntime({key:'prism',kinds:[defineRuntime({kind:'prism',render:prism,camera:{rig:'crystal'}})]})
