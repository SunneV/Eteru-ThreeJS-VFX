import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawWater} from '../../engine/flat/studies.js'
import {currentCamera} from './camera.js'
import {current} from './index.js'

export default definePackRuntime({key:'current',kinds:[defineRuntime({kind:'current',render:current,flat:drawWater,camera:currentCamera,loopRestart:true})]})
export const breaker=definePackRuntime({key:'breaker',kinds:[defineRuntime({kind:'breaker',render:current,flat:drawWater})]})
