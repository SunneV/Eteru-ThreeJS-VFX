import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {legends} from './art/index.js'
import {legendsCamera} from './camera.js'

export default definePackRuntime({key:'legends',kinds:[
  defineRuntime({kind:'legends',render:legends,camera:legendsCamera,loopRestart:true})
]})
