import {defineKind,definePack} from '../../core/registry.js'
import {siege,siegeCatalog} from './index.js'

export default definePack({key:'siege',label:'Sieges',catalog:siegeCatalog,
  kinds:[defineKind({kind:'siege',render:siege})]})
