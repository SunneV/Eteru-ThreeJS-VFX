import {defineKind,definePack} from '../../core/registry.js'
import {frontier,frontierCatalog} from './index.js'

export default definePack({key:'frontier',label:'Vanguard Combat',catalog:frontierCatalog,
  kinds:[defineKind({kind:'frontier',render:frontier})]})
