import {translatedHtml as th} from './dom.js'
import {t} from '../i18n/runtime.js'
import {looks,lookKeys,applyLook,normalizeLooks} from '../engine/looks.js'
export {looks,lookKeys,applyLook,normalizeLooks}

export function styleOptions(s,{btn,icon,range,modes,section,pic,cadence}){
  const profiles={
    cinematic:[t('common.cinema'),t('controls.bloomDepth')],
    natural:[t('common.natural'),t('controls.softLighting')],
    stylized:[t('common.stylized'),t('controls.colorBlocks')],
    ink:[t('controls.inkGlow'),t('controls.outlineRadiance')],
    cartoon:[t('common.cartoon'),t('controls.smooth')],
    toon:[t('common.cartoon'),t('controls.stepped15')]
  }
  const keys={
    cinematic:['fringe'],natural:['softness'],stylized:['facets'],ink:['levels','fringe'],toon:['levels'],cartoon:['levels']
  }
  const cells=Object.entries(profiles).map(([k,[name,hint]])=>btn('set:style:'+k,
    pic(modes[k][1])+'<span><b>'+name+'</b><small>'+hint+'</small></span>',
    name+' · '+hint,'choice'+(s.style===k?' selected':''),'aria-pressed="'+(s.style===k)+'"')).join('')
  const rows=list=>list.map(key=>range(key)).join('')
  const optics=['resolve','lensBlur',...(['natural','cinematic','ink'].includes(s.style)?['air']:[]),'vignette','heat']
  return '<div class="profileTabs">'+cells+'</div>'+
    btn('compare',icon('grid')+t('controls.compare6Styles'),t('controls.compareStyles'),'action')+
    section('character',t('controls.lookControls'),rows(keys[s.style])+range('outline')+cadence+
    `<p class="cadenceNote">${th('controls.cameraSamplingIsIndependentAdjustItIn')}</p>`)+
    section('light',t('controls.light'),rows(['exposure','bloom','lightingPower']))+
    section('look',t('common.color'),rows(['saturation','contrast']))+
    section('optics',t('controls.optics'),rows(optics)+
      `<small class="hint">${th('controls.ecoReducesOpticalProcessing')}</small>`,false)
}
