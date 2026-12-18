import {controlsOf} from '../core/registry.js'
import {supportsAtmosphere} from '../shared/atmosphere.js'
import {measures} from '../core/controls.js'
import {section} from './inspector.js'
import {cadencePicker} from './camera.js'

// Measurement labels depend on the material (controls.measure, see
// core/controls.js). The stored field is normalized so project files retain
// a stable schema across renderer upgrades.
const defaults=['Width','Vertical reach','Density','Turbulence']
export function paramsContent(s,{range,optionsList,btn,icon,esc,undoRedo}){
  const staticField=s.shieldMode==='still'
  const own=controlsOf(s),fields=measures[own.measure]||defaults
  const labeled=(key,i)=>range(key,fields[i])
  const pair=(a,b)=>'<div class="twinFields">'+a+b+'</div>'
  const shape=own.rigid?'':labeled('girth',0)+labeled('stretch',1)
  const pose=section('pose','Size and position',pair(range('scale'),range('height'))+shape)
  const atmosphere=supportsAtmosphere(s)?section('volume','Volume and depth',
    range('volume')+(s.volume>0?range('parallax'):'')+
    '<p class="hint">Orbit the effect to see the separation between light layers.</p>'):''
  const motion=staticField?'':section('motion','Motion and emission',
    range('rate')+(own.steady?'':labeled('density',2)+labeled('turbulence',3))+cadencePicker(s,optionsList))
  const roll=staticField?'':btn('seed',icon('dice')+'New variation','Change the seed and replay','action')+
    '<div class="row between">'+undoRedo[0]+'<label class="small seedField">Seed <input class="inp" type="number" id="variationSeed" min="0" max="4294967295" step="1" value="'+esc(s.seed)+'"></label>'+undoRedo[1]+'</div>'
  return pose+atmosphere+motion+roll
}
