import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {grimoire} from './index.js'

export default definePackRuntime({key:'grimoire',kinds:[defineRuntime({kind:'grimoire',render:grimoire,camera:{rig:'seal'}})]})
