import {defineKind,definePack} from '../../core/registry.js'
import {fracture,fractureCatalog} from './index.js'

export default definePack({key:'fracture',label:'Dimensional Fractures',catalog:fractureCatalog,
  kinds:[defineKind({kind:'fracture',render:fracture})]})
