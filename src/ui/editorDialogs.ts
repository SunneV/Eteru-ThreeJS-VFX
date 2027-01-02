import {lang,t} from '../i18n/runtime.js'
import {homeLanguages,languageSlot} from './languageMenu.js'
import {creatorLinks} from './about.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {ib} from './editorButtons.js'
import {icon} from './icons.js'
import {phaseMenu,settingMenu} from './playbackMenu.js'
import {studioVisits} from './visits.js'
import {guideButton,studioLogo,workspaces} from './workspaceNav.js'
import {workspaceHome} from './workspaces.js'
import {gameChooser,localizeGames} from './gameChooser.js'
import {qualities as qualityLabels} from '../api/state.js'

function homeFooter(){
  const socials=`<nav class="creatorLinks homeProfiles" aria-label="${th('navigation.creatorAndVersion')}">`+creatorLinks(true)+'</nav>'
  const counter='<div class="studioVisits" hidden>'+icon('eye')+`<span>${th('navigation.studioVisits')}</span><strong></strong></div>`
  return '<footer class="homeFooter">'+socials+counter+'</footer>'+homeLanguages()
}

// Dialogs that are views of their own and answer "what is where".
const explained=new Set(['workspaces','catalog','scenes'])

export function createEditorDialogs({curtain,dialog,menu,sound,pic,toast=undefined,release,read}){
  const document=dialog.ownerDocument
  const $=selector=>document.querySelector(selector)
  let modal='',pop='',previousFocus
  function closePop(){pop='';menu.replaceChildren()}
  function showPhases(){
    if(pop==='phases'){closePop();return}
    pop='phases'
    const {state,span,marks,currentDoc,lastPhase}=read()
    phaseMenu(menu,{state,span,marks,currentDoc,lastPhase})
  }
  function openPop(name){
    if(pop===name){closePop();return}
    pop=name
    const {state,speed}=read()
    settingMenu(menu,name,name==='speed'?speed:state.quality,qualityLabels)
  }
  function showModal(type,title,image,html,footer='',versionText?){
    if(modal==='workspaces')visits.stop()
    release(modal)
    sound.stop()
    $('#notice').hidden=true
    if(!modal)previousFocus=document.activeElement
    closePop()
    modal=type
    curtain.hidden=false
    dialog.className='paper '+type
    const badge=type==='games'?ib('home','left',t('common.home')):
      type==='workspaces'?'':type==='exports'||type==='delivery'?icon(image):pic(image)
    const heading=type==='workspaces'?studioLogo():esc(title)+
      (versionText==null?'':' <small class="version">'+esc(versionText)+'</small>')
    const content='<header>'+badge+'<h2 id="modalName">'+heading+'</h2>'+(type==='catalog'?'<span class="count"></span>':'')+(explained.has(type)?guideButton():'')+(type==='workspaces'?'':languageSlot)+ib('close','close',t('common.close'))+'</header>'+html
    dialog.innerHTML=footer?'<div class="paper workspaceWindow">'+content+'</div>'+footer:content
    dialog.scrollTop=0
    dialog.querySelector('button:not(.guideLaunch)')?.focus({preventScroll:true})
  }
  function closeModal(){
    if(!modal||read().working)return
    if(modal==='workspaces')visits.stop()
    release(modal)
    modal='';curtain.hidden=true;dialog.innerHTML=''
    previousFocus?.focus?.({preventScroll:true})
    previousFocus=null
  }
  function modalKey(e){
    if(e.key==='Enter'&&e.target.id==='query')$('.listRow')?.click()
    if(e.key==='Tab'){
      const els=[...dialog.querySelectorAll('button:not(:disabled), a[href], select, input, [tabindex="0"]')]
      if(e.shiftKey&&e.target===els[0]){e.preventDefault();els.at(-1)?.focus()}
      else if(!e.shiftKey&&e.target===els.at(-1)){e.preventDefault();els[0]?.focus()}
    }
  }

  const visits=studioVisits()
  function openGames(){
    showModal('games','Eteru Game','',gameChooser())
  }
  function openWorkspaces(){
    showModal('workspaces','Eteru VFX','layers',workspaceHome(),homeFooter())
    visits.display(dialog.querySelector('.studioVisits'))
    dialog.querySelector('.workspaceCard')?.focus?.({preventScroll:true})
  }

  // Update the visible landing page in place. Keep images, keyboard focus,
  // the visit counter and the editor behind the dialog intact.
  function localizeHome(){
    for(const [key,title,summary] of workspaces()){
      const card=dialog.querySelector('[data-act="workspace:'+key+'"]')
      card.querySelector('strong').textContent=title
      card.querySelector('small').textContent=summary
    }
    const nav=dialog.querySelector('.homeLanguages')
    nav.setAttribute('aria-label',t('common.changeLanguage'))
    for(const option of nav.querySelectorAll('button')){
      option.setAttribute('aria-pressed',String(option.dataset.homeLanguage===lang))
    }
    const close=dialog.querySelector('[data-act="close"]')
    close.title=t('common.close')
    close.setAttribute('aria-label',close.title)
    const guide=dialog.querySelector('.guideLaunch')
    if(guide){guide.title=t('guide.open');guide.setAttribute('aria-label',guide.title)}
    dialog.querySelector('.homeProfiles').setAttribute('aria-label',t('navigation.creatorAndVersion'))
    dialog.querySelector('.releaseMark').title=t('about.openTheEteruThreeJsVfxRepository')
    dialog.querySelector('.studioVisits span').textContent=t('navigation.studioVisits')
    visits.localize()
  }

  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else throw Error()
    }catch{toast(t('navigation.fullscreenModeIsUnavailableInThisView'))}
  }

  return {
    showModal,closeModal,showPhases,openPop,closePop,modalKey,fullscreen,openWorkspaces,localizeHome,visits,
    openGames,localizeGames:()=>localizeGames(dialog),
    get modal(){return modal},
    get pop(){return pop}
  }
}
