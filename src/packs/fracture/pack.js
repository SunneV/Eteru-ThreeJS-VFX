import {defineKind,definePack} from '../../core/registry.js'
import {drawFracture} from './flat.js'
import {fracture,fractureCatalog} from './index.js'

export default definePack({key:'fracture',label:'Dimensional Fractures',search:{fresh:true},catalog:fractureCatalog,
  kinds:[defineKind({kind:'fracture',render:fracture,controls:{rigid:true},search:{tags:'spacetime rift dimensional fractures time warp'},flat:drawFracture})]})
