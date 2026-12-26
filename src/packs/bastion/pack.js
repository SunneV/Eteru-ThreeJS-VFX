import {defineKind,definePack} from '../../core/registry.js'
import {hint,pair,range,select,when} from '../../core/controls.js'
import {barrierContacts} from './contacts.js'
import {bastionCatalog} from './catalog.js'

import {wardModes as responses,wardLoops,wardBreaks} from '../../core/wardModes.js'
function parse(s,data){
  if(Number.isFinite(data.impactZ))s.impactZ=Math.min(12,Math.max(-12,data.impactZ))
  s.shieldMode=Object.hasOwn(responses,data.shieldMode)?data.shieldMode:'powered'
  s.loop=wardLoops(s.shieldMode)
  if(s.shieldMode==='still')s.repeat=true
}

export default definePack({key:'bastion',label:'Barriers',catalog:bastionCatalog,
  kinds:[defineKind({kind:'bastion',controls:{rigid:true,steady:true,shieldModes:Object.keys(responses),title:'Barrier',extraKeys:['impactZ'],parse,
    fields:[select('shieldMode','Behavior',responses),hint('Tap the surface to strike it. Drag to move the view.'),
      select('finish','Material',['Hex cells','Seals','Magnetic','Metal','Ice','Prism']),range('damage'),
      ...when(s=>['break','absorb','impact'].includes(s.shieldMode),range('force'),range('shockRadius'),range('spall'),pair('impactX','impactY'))]},marks:s=>[[0,'Protective field'],[.36,'Impact'],[.52,'Response'],[.8,s.loop?'Recovery':'Fade-out']],score:{barrier:true},search:{families:['bastion'],taxonomy:{type:'barrier',role:'defense',archetype:'shield-barrier'}},contacts:barrierContacts,
    interface:{
      inputs:{shieldMode:{type:'enum',enum:Object.keys(responses),default:'powered',bind:['render.params.shieldMode']},
        wardBreak:{type:'enum',enum:Object.keys(wardBreaks),default:'burst',bind:['render.params.wardBreak']},
        finish:{type:'integer',min:0,max:5,default:0,bind:['render.params.finish']},
        damage:{type:'number',min:0,max:2,default:0.5,bind:['render.params.damage']},
        strength:{type:'number',min:0.1,max:10,default:1,bind:['render.params.strength']},
        force:{type:'number',min:0.1,max:3,default:1,bind:['render.params.force']}},
      anchors:{origin:[0,0,0],impact:[0,1.5,0],ground:[0,0,0]},
      events:['contact','impact','break'],
      actions:Object.keys(responses)
    }})]})
