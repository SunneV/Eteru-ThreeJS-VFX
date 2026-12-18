import {defineKind,definePack} from '../../core/registry.js'
import {grimoire,grimoireCatalog} from './index.js'

export default definePack({key:'grimoire',label:'Ancient Grimoire',catalog:grimoireCatalog,
  kinds:[defineKind({kind:'grimoire',render:grimoire})]})
