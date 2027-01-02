import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawKiln} from '../../engine/flat/studies.js'
import {kilnCamera} from './camera.js'
import {kiln} from './index.js'

export default definePackRuntime({key:'kiln',kinds:[defineRuntime({kind:'kiln',render:kiln,flat:drawKiln,camera:kilnCamera,loopRestart:true})]})
