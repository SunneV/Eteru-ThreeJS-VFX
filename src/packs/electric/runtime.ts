import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawElectric} from './flat.js'
import {electricCamera} from './camera.js'
import {electric} from './index.js'

export default definePackRuntime({key:'electric',kinds:[defineRuntime({kind:'electric',render:electric,flat:drawElectric,camera:electricCamera,loopRestart:true})]})
