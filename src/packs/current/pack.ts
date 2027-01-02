import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {currentCatalog} from './catalog.js'
import {breakerCatalog} from './breakers.js'

const water=studyClip(()=>4767,e=>e.kind==='current'||e.kind==='breaker')

export default definePack({key:'current',label:'Water Choreography',search:{fresh:true},catalog:currentCatalog,
  kinds:[defineKind({kind:'current',controls:{measure:'water',clip:water},search:{study:true,families:['fluids'],tags:'water ribbons drop whirlpool splash vortex',taxonomy:{type:'water-flow',role:'environment',archetype:'water-fluid'}},
    interface:{anchors:{origin:[0,0,0],impact:[0,0.2,0]},events:['splash','wave'],actions:['start','stop']}})]})
export const breaker=definePack({key:'breaker',label:'Water Impacts',search:{fresh:true},catalog:breakerCatalog,
  kinds:[defineKind({kind:'breaker',controls:{measure:'water',clip:water},search:{families:['fluids'],taxonomy:{type:'water-flow',role:'attack',archetype:'water-fluid'}}})]})
