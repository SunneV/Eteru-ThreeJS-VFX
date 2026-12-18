import {defineKind,definePack} from '../../core/registry.js'
import {prism,prismCatalog} from './index.js'

export default definePack({key:'prism',label:'Neon Geometry',catalog:prismCatalog,
  kinds:[defineKind({kind:'prism',render:prism})]})
