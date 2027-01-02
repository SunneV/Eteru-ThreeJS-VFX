import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {tempest} from './index.js'

export default definePackRuntime({key:'tempest',kinds:[defineRuntime({kind:'tempest',render:tempest,camera:{rig:'elemental'}})]})
