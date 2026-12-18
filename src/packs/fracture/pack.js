import {defineKind,definePack} from '../../core/registry.js'
import {drawFracture} from './flat.js'
import {fracture,fractureCatalog} from './index.js'

export default definePack({key:'fracture',label:'Dimensional Fractures',catalog:fractureCatalog,
  kinds:[defineKind({kind:'fracture',render:fracture,flat:drawFracture})]})
