import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {drawElectric} from './flat.js'
import {electricCamera} from './camera.js'
import {electric,electricCatalog} from './index.js'

// Authored stage notes of single electric studies.
function direct(s,i,key){
  if(s.id===4785&&key==='Return stroke')return 'A second stroke strikes beside the first channel.'
  if(s.id===4799&&key==='Grounding')return 'Five branches hit separate points in succession.'
  if(s.id===4803&&key==='Sweep')return 'The strike line advances from left to right.'
  if(s.id===4790&&key==='Rise')return 'The arc brightens between the two electrodes.'
  if(s.id===4801&&key==='Arc')return 'Hot air lifts the arc along the diverging rails.'
  if(s.id===4798&&key==='Grounding')return 'A ground contact starts a spreading network.'
}
export default definePack({key:'electric',label:'Electricity',search:{fresh:true},catalog:electricCatalog,
  kinds:[defineKind({kind:'electric',render:electric,controls:{measure:'discharge',lead:[select('electricID','Discharge',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind==='electric').map(e=>[e.id,ui.names(e)[0]])),s=>s.id),
    hint((s,ui)=>ui.names(s)[1]),range('voltage'),range('width'),range('branches')]},score:{direct},search:{families:['electric'],tags:'electricity thunder lightning current arc bolt discharge'},flat:drawElectric,camera:electricCamera,loopRestart:true})]})
