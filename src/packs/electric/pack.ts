import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {electricCatalog} from './catalog.js'

const direct=(s,i,key)=>s.note?.[key]
export default definePack({key:'electric',label:'Electricity',search:{fresh:true},catalog:electricCatalog,
  kinds:[defineKind({kind:'electric',controls:{measure:'discharge',lead:[select('electricID','Discharge',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind==='electric').map(e=>[e.id,ui.names(e)[0]])),s=>s.id),
    hint((s,ui)=>ui.names(s)[1]),range('voltage'),range('width'),range('branches')]},score:{direct},search:{families:['electric'],tags:'electricity thunder lightning current arc bolt discharge',taxonomy:{type:'lightning',role:'attack',archetype:'lightning-arc'}},
    interface:{anchors:{origin:[0,0,0],target:[0,0.4,3],impact:[0,0.4,3]},events:['contact','impact'],actions:['start','stop']}})]})
