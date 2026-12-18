import {defineKind,definePack} from '../../core/registry.js'
import {judgmentCatalog} from './catalog.js'

export default definePack({key:'judgment',label:'Sky Judgments',search:{fresh:true},catalog:judgmentCatalog,
  kinds:[defineKind({kind:'judgment',controls:{rigid:true},score:{direct:(s,i,key,lines)=>i===1?0:i===5&&lines[1]?1:null},search:{tags:'sky judgment heavenly beam incantation spell circle ray charge',taxonomy:{type:'beam',role:'attack',archetype:'beam-ray'}}})]})
