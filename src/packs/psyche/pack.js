import {defineKind,definePack} from '../../core/registry.js'
import {psyche,psycheCatalog} from './index.js'

export default definePack({key:'psyche',label:'Psychic Force',catalog:psycheCatalog,
  kinds:[defineKind({kind:'psyche',render:psyche})]})
