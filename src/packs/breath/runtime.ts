import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {breath} from './index.js'

export default definePackRuntime({key:'breath',kinds:[defineRuntime({kind:'breath',render:breath,camera:{rig:'edge',shot:'track'}})]})
