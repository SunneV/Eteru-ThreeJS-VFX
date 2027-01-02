import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {pyre} from './index.js'

export default definePackRuntime({key:'pyre',kinds:[defineRuntime({kind:'pyre',render:pyre,look:{fiery:true},camera:{rig:'flame'}})]})
