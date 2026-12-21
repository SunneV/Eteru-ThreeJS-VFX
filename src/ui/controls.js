import {translatedHtml as th,escapeHtml as escape} from './dom.js'
import {t,label} from '../i18n/runtime.js'
import {controlsOf} from '../core/registry.js'
import {supportsAtmosphere} from '../shared/atmosphere.js'
import {measures} from '../core/controls.js'
import {section} from './inspector.js'
import {variationInfo} from './variation.js'
import {cadencePicker} from './camera.js'
import {reactionChoices,reactions} from '../core/reactionSettings.js'

// Measurement labels depend on the material (controls.measure, see
// core/controls.js). The stored field is normalized so project files retain
// a stable schema across renderer upgrades.
const defaults=['Width','Vertical reach','Density','Turbulence']
export function paramsContent(s,{range,optionsList,btn,icon,esc,segments,undoRedo}){
  const spec=reactions[s.surfaceResponse]
  const reaction=spec&&segments?section('reaction',escape(label('editorTerms',spec.label)),
    Object.keys(spec.defaults).map(k=>reactionChoices[k]?segments(k,reactionChoices[k]):range(k)).join('')+
    `<p class="hint">${th('controls.effectDetail')}</p>`+segments('lod',{'0':t('controls.full'),'2':t('controls.compact'),auto:t('common.auto')})+
    btn('testResponse',icon('sword')+` ${t('controls.tryInCombat')}`,t('controls.playThisReactionWithCombatActors'),'action')):''
  const staticField=s.shieldMode==='still'
  const custom=spec&&s.surfaceResponse!=='shore'&&s.subject!=='cloud'&&!s.mods?.length
  const own=controlsOf(s),fields=custom?defaults:measures[own.measure]||defaults
  const labeled=(key,i)=>range(key,fields[i])
  const pair=(a,b)=>'<div class="twinFields">'+a+b+'</div>'
  const shape=own.rigid?'':labeled('girth',0)+labeled('stretch',1)
  const pose=section('pose',t('controls.sizeAndPosition'),pair(range('scale'),range('height'))+shape)
  const atmosphere=!custom&&supportsAtmosphere(s)?section('volume',t('controls.volumeAndDepth'),
    range('volume')+(s.volume>0?range('parallax'):'')+
    `<p class="hint">${th('controls.orbitTheEffectToSeeTheSeparation')}</p>`):''
  const motion=staticField?'':section('motion',t('controls.motionAndEmission'),
    range('rate')+(custom||own.steady?'':labeled('density',2)+labeled('turbulence',3))+cadencePicker(s,optionsList))
  const roll=btn('seed',icon('dice')+t('controls.newVariation'),t('controls.changeTheSeedAndReplay'),'action')+
    '<div class="row between">'+undoRedo[0]+`<label class="small seedField">${th('common.seed')} <input class="inp" type="number" id="variationSeed" min="0" max="4294967295" step="1" value="`+esc(s.seed)+'"></label>'+undoRedo[1]+'</div>'+variationInfo(s)+
    btn('variationLink',t('controls.copyVariationLink'),t('controls.copyALinkToThisPresetAnd'),'action')
  return reaction+pose+atmosphere+motion+roll
}
