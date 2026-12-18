import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawOcean} from './flat.js'
import {tide} from './index.js'

export default definePackRuntime({key:'tide',kinds:[defineRuntime({kind:'tide',render:tide,flat:drawOcean,camera:{rig:'sea',calm:true}})]})
