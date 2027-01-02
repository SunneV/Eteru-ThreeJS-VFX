import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {biome} from './index.js'

export default definePackRuntime({key:'biome',kinds:[defineRuntime({kind:'biome',render:biome,camera:{rig:'growth'}})]})
