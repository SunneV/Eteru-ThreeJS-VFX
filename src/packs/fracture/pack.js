import {defineKind,definePack} from '../../core/registry.js'
import {fractureCatalog} from './catalog.js'

export default definePack({key:'fracture',label:'Dimensional Fractures',search:{fresh:true},catalog:fractureCatalog,
  kinds:[defineKind({kind:'fracture',controls:{rigid:true},search:{tags:'spacetime rift dimensional fractures time warp',taxonomy:{type:'rift',role:'attack',archetype:'debris-fracture'}},
    interface:{anchors:{origin:[0,1.5,0],impact:[0,0.4,0]},events:['break','blast'],actions:['start','stop']}})]})
