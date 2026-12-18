import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {kilnCatalog} from './catalog.js'

function direct(s,i,key){
  if(s.id===4782&&key==='Rotation')return 'The flames circle back to the starting point.'
  if(s.id===4783&&key==='Compression')return 'The two jet fronts meet and compress.'
}
export default definePack({key:'kiln',label:'Living Fire',search:{fresh:true},catalog:kilnCatalog,
  kinds:[defineKind({kind:'kiln',controls:{measure:'fire',clip:studyClip(s=>s.variant<6?4773:4779)},score:{direct},search:{study:true,families:['fire','elements'],tags:'fire smoke embers flame inferno',words:e=>e.variant<6?'orb sphere':'wind hearth',series:{plasma:e=>e.variant<6,hearth:e=>e.variant>=6}}})]})
