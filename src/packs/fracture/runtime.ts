import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawFracture} from './flat.js'
import {fracture} from './index.js'

export default definePackRuntime({key:'fracture',kinds:[defineRuntime({kind:'fracture',render:fracture,flat:drawFracture})]})
