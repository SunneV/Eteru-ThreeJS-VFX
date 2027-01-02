import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawSiege} from './flat.js'
import {siegeCamera} from './camera.js'
import {siege} from './index.js'

export default definePackRuntime({key:'siege',kinds:[defineRuntime({kind:'siege',render:siege,flat:drawSiege,camera:siegeCamera})]})
