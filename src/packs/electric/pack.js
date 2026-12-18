import {defineKind,definePack} from '../../core/registry.js'
import {drawElectric} from './flat.js'
import {electricCamera} from './camera.js'
import {electric,electricCatalog} from './index.js'

export default definePack({key:'electric',label:'Electricity',catalog:electricCatalog,
  kinds:[defineKind({kind:'electric',render:electric,flat:drawElectric,camera:electricCamera,loopRestart:true})]})
