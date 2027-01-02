import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {celestia} from './index.js'

export default definePackRuntime({key:'celestia',kinds:[defineRuntime({kind:'celestia',render:celestia,camera:{rig:'aura'}})]})
