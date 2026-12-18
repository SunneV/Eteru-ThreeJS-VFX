import {defineKind,definePack} from '../../core/registry.js'
import {drawConflux} from './flat.js'
import {conflux,confluxCatalog} from './index.js'

export default definePack({key:'conflux',label:'Elemental Clashes',catalog:confluxCatalog,
  kinds:[defineKind({kind:'conflux',render:conflux,flat:drawConflux})]})
