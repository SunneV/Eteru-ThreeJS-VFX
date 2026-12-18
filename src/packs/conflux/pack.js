import {defineKind,definePack} from '../../core/registry.js'
import {confluxCatalog} from './catalog.js'

export default definePack({key:'conflux',label:'Elemental Clashes',search:{fresh:true,combined:true},catalog:confluxCatalog,
  kinds:[defineKind({kind:'conflux',controls:{rigid:true},search:{tags:'elemental clashes element clash collision reactions',taxonomy:{type:'explosion',role:'attack',archetype:'burst-explosion'}}})]})
