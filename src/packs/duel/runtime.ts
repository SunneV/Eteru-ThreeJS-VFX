import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {duel} from './index.js'

export default definePackRuntime({key:'duel',kinds:[defineRuntime({kind:'duel',render:duel,camera:{rig:'elemental'}})]})
