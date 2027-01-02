import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {kilnCatalog} from './catalog.js'

const direct=(s,i,key)=>s.note?.[key]
export default definePack({key:'kiln',label:'Living Fire',search:{fresh:true},catalog:kilnCatalog,
  kinds:[defineKind({kind:'kiln',controls:{measure:'fire',clip:studyClip(s=>s.variant<6?4773:4779)},score:{direct},search:{study:true,families:['fire','elements'],tags:'fire smoke embers flame inferno',taxonomy:{type:'fire',role:'ambient',archetype:'fire-plume'},classify:e=>e.variant<6?{type:'aura',role:'ambient',archetype:'vortex-gravity'}:null,words:e=>e.variant<6?'orb sphere':'wind hearth',series:{plasma:e=>e.variant<6,hearth:e=>e.variant>=6}},
    interface:{anchors:{origin:[0,1.2,0],ground:[0,0,0]},events:['blast'],actions:['start','stop','fade']}})]})
