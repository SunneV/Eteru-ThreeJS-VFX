import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {babylon} from './index.js'

export default definePackRuntime({key:'babylon',kinds:[defineRuntime({kind:'babylon',render:babylon,camera:{rig:'formation',shot:'rise'}})]})
