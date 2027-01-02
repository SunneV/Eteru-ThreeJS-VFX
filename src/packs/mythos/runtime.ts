import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {mythos} from './index.js'

export default definePackRuntime({key:'mythos',kinds:[defineRuntime({kind:'mythos',render:mythos,camera:{rig:'force'}})]})
