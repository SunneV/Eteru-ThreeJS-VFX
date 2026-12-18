import {defineKind,definePack} from '../../core/registry.js'
import {hint,pair,range,select,when} from '../../core/controls.js'
import {drawBarrier,bastionPick} from './flat.js'
import {bastionCamera} from './camera.js'
import {barrierContacts} from './contacts.js'
import {bastion} from './renderer.js'
import {bastionCatalog} from './catalog.js'

const responses={powered:'Energy flow',still:'Static',raise:'Build and dissolve',impact:'Hit and recover',break:'Hit and break'}
// A saved project chooses one of the barrier behaviours.
function parse(s,data){
  if(Number.isFinite(data.impactZ))s.impactZ=Math.min(12,Math.max(-12,data.impactZ))
  s.shieldMode=Object.hasOwn(responses,data.shieldMode)?data.shieldMode:'powered'
  s.loop=!['break','raise'].includes(s.shieldMode)
  if(s.shieldMode==='still')s.repeat=true
}

export default definePack({key:'bastion',label:'Barriers',catalog:bastionCatalog,
  kinds:[defineKind({kind:'bastion',render:bastion,controls:{rigid:true,steady:true,shieldModes:Object.keys(responses),title:'Barrier',extraKeys:['impactZ'],parse,
    fields:[select('shieldMode','Behavior',responses),hint('Tap the surface to strike it. Drag to move the view.'),
      select('finish','Material',['Hex cells','Seals','Magnetic','Metal','Ice','Prism']),range('damage'),
      ...when(s=>['break','impact'].includes(s.shieldMode),range('force'),range('shockRadius'),range('spall'),pair('impactX','impactY'))]},marks:s=>[[0,'Protective field'],[.36,'Impact'],[.52,'Response'],[.8,s.loop?'Recovery':'Fade-out']],score:{barrier:true},search:{families:['bastion']},look:{steady:true},flat:drawBarrier,pick:bastionPick,camera:{...bastionCamera,calm:true},contacts:barrierContacts})]})
