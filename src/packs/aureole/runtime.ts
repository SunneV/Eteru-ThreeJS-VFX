import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawWard} from '../../engine/flat/studies.js'
import {aureoleCamera} from './camera.js'
import {aureole} from './index.js'

export default definePackRuntime({key:'aureole',kinds:[defineRuntime({kind:'aureole',render:aureole,flat:drawWard,camera:aureoleCamera})]})
