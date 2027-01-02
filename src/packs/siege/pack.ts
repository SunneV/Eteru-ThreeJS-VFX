import {defineKind,definePack} from '../../core/registry.js'
import {range} from '../../core/controls.js'
import {siegeCatalog} from './catalog.js'

export default definePack({key:'siege',label:'Sieges',search:{fresh:true,combined:true},catalog:siegeCatalog,
  kinds:[defineKind({kind:'siege',controls:{rigid:true,fields:[range('shockRadius'),range('spall')]},score:{direct:(s,i,key,lines)=>i===2?(lines[1]?1:0):null},search:{tags:'siege defense defence attack barrage shield',taxonomy:{type:'volley',role:'attack',archetype:'projectile-volley'}}})]})
