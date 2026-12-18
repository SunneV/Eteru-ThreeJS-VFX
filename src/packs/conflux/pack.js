import {defineKind,definePack} from '../../core/registry.js'
import {drawConflux} from './flat.js'
import {conflux,confluxCatalog} from './index.js'

export default definePack({key:'conflux',label:'Elemental Clashes',search:{fresh:true,combined:true},catalog:confluxCatalog,
  kinds:[defineKind({kind:'conflux',render:conflux,controls:{rigid:true},search:{tags:'elemental clashes element clash collision reactions'},flat:drawConflux})]})
