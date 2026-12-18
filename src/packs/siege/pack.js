import {defineKind,definePack} from '../../core/registry.js'
import {drawSiege} from './flat.js'
import {siegeCamera} from './camera.js'
import {siege,siegeCatalog} from './index.js'

export default definePack({key:'siege',label:'Sieges',catalog:siegeCatalog,
  kinds:[defineKind({kind:'siege',render:siege,flat:drawSiege,camera:siegeCamera})]})
