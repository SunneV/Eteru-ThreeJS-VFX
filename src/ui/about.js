import {t as msg} from '../i18n/runtime.js'
import {icon,socialBadge} from './icons.js'
import {version} from '../i18n/lang.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'

const profiles=[
  ['x','X','https://x.com/_SunneV_','@_SunneV_'],
  ['yt','YouTube','https://www.youtube.com/@SunneV','@sunnev'],
  ['github','GitHub','https://github.com/SunneV','SunneV']
]
const repository='https://github.com/SunneV/Eteru-ThreeJS-VFX'
function releaseLink(cls='releaseMark'){
  return '<a class="'+cls+'" href="'+repository+`" target="_blank" rel="noopener noreferrer" title="${th('about.openTheEteruThreeJsVfxRepository')}">v`+version+'</a>'
}
export function creatorLinks(showVersion=false){
  return (showVersion?releaseLink():'')+'<strong>SunneV</strong>'+profiles.map(([key,site,url,handle])=>{
    return '<a href="'+url+'" target="_blank" rel="noopener noreferrer" title="'+url+'" aria-label="'+site+' · '+handle+'">'+
      socialBadge(key)+'</a>'
  }).join('')
}

export function help(showModal,btn){
  const features=[
    [msg('about.chooseAnEffect'),msg('about.searchTheLibraryByNameOrId')],
    [msg('about.generateAVariation'),msg('about.useTuneToAdjustScaleAndMotion')],
    [msg('common.export'),msg('about.saveAThreeJsModuleAShader')]
  ]
  const shortcutGroups=[
    [msg('about.playbackTimeline'),[['Space',msg('about.playPause')],['R',msg('about.replayFromStart')],[', / .',msg('about.stepFrame')],['I / O',msg('about.setABPoints')],['P',msg('about.loopPhaseOrRange')],['T',msg('about.showHideTracks')],[msg('about.dragDivider'),msg('about.retimeEffectPhases')]]],
    [msg('about.libraryNavigation'),[['K',msg('about.effectLibrary')],['J',msg('about.javaScriptCatalog')],['G',msg('about.text3dStillsGallery')],['L',msg('about.randomEffect')],['←  →',msg('about.previousNextEffect')]]],
    [msg('about.studioProCamera'),[['Shift+S',msg('about.sceneCatalog')],['N',msg('about.nodeGraphInspector')],['D',msg('about.liveDebuggerGizmos')],['Shift+L',msg('about.liveMcpSync')],['0 / C',msg('about.resetCameraView')],['M',msg('about.previewSound')]]],
    [msg('about.workspace'),[['Ctrl Z / Y',msg('about.undoRedo')],['H',msg('about.hideShowHud')],['F',msg('common.fullscreen')],['?',msg('guide.title')],[msg('about.dragHeader'),msg('about.movePanel')],[msg('about.doubleClickHeader'),msg('about.resetPanelPosition')]]]
  ]
  showModal('help',msg('about.aboutShortcuts2'),'book',
    '<div class="about">'+
      '<div class="aboutHero">'+
        '<div class="aboutBrand">'+
          '<h3>Eteru-ThreeJS-VFX '+releaseLink('aboutVer')+'</h3>'+
          `<p>${th('about.proceduralVfxGeneratorForThreeJsR187')}</p>`+
        '</div>'+
        '<div class="creatorLinks">'+creatorLinks()+'</div>'+
      '</div>'+
      '<div class="aboutCards">'+features.map(([t,d])=>'<div class="aboutCard"><b>'+t+'</b><p>'+d+'</p></div>').join('')+'</div>'+
      `<div class="aboutSectionTitle">${th('about.keyboardShortcuts')}</div>`+
      '<div class="shortcutGrid">'+shortcutGroups.map(([title,rows])=>
        '<div class="shortcutGroup"><h4>'+title+'</h4>'+
        rows.map(([k,label])=>'<div class="shortcutRow"><span>'+label+'</span><kbd>'+k+'</kbd></div>').join('')+
        '</div>').join('')+
      '</div>'+
      '<div class="aboutFoot">'+
        `<span class="aboutCredit">Apache-2.0 · <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX" target="_blank" rel="noopener noreferrer">${th('about.sourceCode')}</a></span>`+
        // The review stands in the effects view, beside its library.
        (document.body.classList.contains('creativeActive')||document.body.classList.contains('combatActive')?'':btn('spellReview',icon('star')+msg('library.reviewNineArcaneForms'),msg('library.reviewNineArcaneForms'),'action'))+
        btn('licenses',icon('file')+msg('about.licensesNotices'),msg('about.viewApache20AndThirdParty'),'action')+
      '</div>'+
    '</div>')
}
export async function licenses(showModal){
  let text=document.querySelector('#licenses')?.textContent
  if(!text)try{
    const r=await fetch('./licenses.txt')
    if(r.ok)text=await r.text()
  }catch{ /* Development server: read the individual license files below. */ }
  if(!text)try{
    text=(await Promise.all(['LICENSE','NOTICE','THIRD_PARTY.md',...['three','bree-serif','nunito'].map(k=>'vendor/'+k+'.LICENSE.txt')].map(async name=>(await fetch('./'+name)).text()))).join('\n\n')
  }catch{text='LICENSE · NOTICE · THIRD_PARTY.md'}
  showModal('license',msg('about.licenses'),'book','<pre>'+esc(text)+'</pre>')
}
