import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {umbra} from './index.js'

export default definePackRuntime({key:'umbra',kinds:[defineRuntime({kind:'umbra',render:umbra,camera:{rig:'seal'}})]})
