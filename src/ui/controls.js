import {supportsAtmosphere} from '../effects/cinema/atmosphere.js'
import {section} from './inspector.js'
import {cadencePicker} from './camera.js'

// Measurement labels depend on the material. The stored field is normalized
// so project files retain a stable schema across renderer upgrades.
const families=new Map()
function register(kinds,labels){
  for(const kind of kinds.split(' '))families.set(kind,labels)
}
register('kiln flame burst inferno pyre sparks',['Flame spread','Flame height','Embers and sparks','Convection'])
register('waterfall fountain splash ripple wave current breaker tide',['Water spread','Crest height','Spray and foam','Choppiness'])
register('plumes smoke mist dust',['Plume width','Plume height','Plume density','Eddies'])
register('orb storm snow rain wind leaves mist stars motes fireflies',['Field width','Field height','Particle density','Drift'])
register('vortex elemental cataclysm',['Vortex diameter','Column height','Particle density','Eddies'])
register('blade slash trail spirit breath gesture',['Sweep reach','Arc height','Spark density','Trail turbulence'])
register('empower heal aura crystals runes vines',['Aura radius','Aura height','Mote density','Turbulence'])
register('bolt electric laser beam wall',['Field width','Discharge height','Particle density','Turbulence'])
const rigid=new Set(['bastion','shield','aureole','tracks','steps','volley','siege','judgment','bolide','conflux','fracture','portal','rift','projectile','meteor'])
const defaults=['Width','Vertical reach','Density','Turbulence']
export function paramsContent(s,{range,optionsList,btn,icon,esc,undoRedo}){
  const staticField=s.shieldMode==='still'
  const fields=families.get(s.kind)||defaults
  const labeled=(key,i)=>range(key,fields[i])
  const pair=(a,b)=>'<div class="twinFields">'+a+b+'</div>'
  const shape=rigid.has(s.kind)?'':labeled('girth',0)+labeled('stretch',1)
  const pose=section('pose','Size and position',pair(range('scale'),range('height'))+shape)
  const atmosphere=supportsAtmosphere(s)?section('volume','Volume and depth',
    range('volume')+(s.volume>0?range('parallax'):'')+
    '<p class="hint">Orbit the effect to see the separation between light layers.</p>'):''
  const motion=staticField?'':section('motion','Motion and emission',
    range('rate')+(['bastion','shield'].includes(s.kind)?'':labeled('density',2)+labeled('turbulence',3))+cadencePicker(s,optionsList))
  const roll=staticField?'':btn('seed',icon('dice')+'New variation','Change the seed and replay','action')+
    '<div class="row between">'+undoRedo[0]+'<label class="small seedField">Seed <input class="inp" type="number" id="variationSeed" min="0" max="4294967295" step="1" value="'+esc(s.seed)+'"></label>'+undoRedo[1]+'</div>'
  return pose+atmosphere+motion+roll
}
