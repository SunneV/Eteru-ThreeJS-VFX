import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawConflux} from './flat.js'
import {conflux} from './index.js'

export default definePackRuntime({key:'conflux',kinds:[defineRuntime({kind:'conflux',render:conflux,flat:drawConflux})]})
