import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {curse} from './index.js'

export default definePackRuntime({key:'curse',kinds:[defineRuntime({kind:'curse',render:curse,camera:{rig:'orbit'}})]})
