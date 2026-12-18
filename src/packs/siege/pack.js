import {defineKind,definePack} from '../../core/registry.js'
import {range} from '../../core/controls.js'
import {drawSiege} from './flat.js'
import {siegeCamera} from './camera.js'
import {siege,siegeCatalog} from './index.js'

export default definePack({key:'siege',label:'Sieges',search:{fresh:true,combined:true},catalog:siegeCatalog,
  kinds:[defineKind({kind:'siege',render:siege,controls:{rigid:true,fields:[range('shockRadius'),range('spall')]},score:{direct:(s,i,key,lines)=>i===2?(lines[1]?1:0):null},search:{tags:'siege defense defence attack barrage shield'},flat:drawSiege,camera:siegeCamera})]})
