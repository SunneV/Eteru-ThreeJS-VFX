import {defineKind,definePack} from '../../core/registry.js'
import {tempest,tempestCatalog} from './index.js'

export default definePack({key:'tempest',label:'High Sorcery',catalog:tempestCatalog,
  kinds:[defineKind({kind:'tempest',render:tempest})]})
