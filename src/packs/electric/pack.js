import {defineKind,definePack} from '../../core/registry.js'
import {electric,electricCatalog} from './index.js'

export default definePack({key:'electric',label:'Electricity',catalog:electricCatalog,
  kinds:[defineKind({kind:'electric',render:electric,loopRestart:true})]})
