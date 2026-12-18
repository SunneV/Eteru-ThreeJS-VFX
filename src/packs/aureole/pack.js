import {defineKind,definePack} from '../../core/registry.js'
import {drawWard} from '../../engine/flat/studies.js'
import {aureoleCamera} from './camera.js'
import {aureole,aureoleCatalog} from './index.js'

export default definePack({key:'aureole',label:'Light Vaults',catalog:aureoleCatalog,
  kinds:[defineKind({kind:'aureole',render:aureole,flat:drawWard,camera:aureoleCamera})]})
