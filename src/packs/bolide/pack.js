import {defineKind,definePack} from '../../core/registry.js'
import {bolide,bolideCatalog} from './index.js'

export default definePack({key:'bolide',label:'Meteors',catalog:bolideCatalog,
  kinds:[defineKind({kind:'bolide',render:bolide})]})
