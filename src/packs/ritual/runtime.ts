import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {ritual} from './index.js'

export default definePackRuntime({key:'ritual',kinds:[defineRuntime({kind:'ritual',render:ritual,camera:{rig:'sigil',shot:'rise'}})]})
