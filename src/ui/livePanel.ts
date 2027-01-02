import {t} from '../i18n/runtime.js'
import {translatedHtml as th} from './dom.js'
import {listeners} from '../engine/listeners.js'

const MAGIC_SIGIL=`<svg class="liveSigil" viewBox="0 0 36 36" aria-hidden="true">
  <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.7"/>
  <circle cx="18" cy="18" r="10.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.85"/>
  <polygon points="18,4 28,25 8,25" fill="none" stroke="currentColor" stroke-width="1.25" opacity="0.85"/>
  <polygon points="18,32 28,11 8,11" fill="none" stroke="currentColor" stroke-width="1.15" opacity="0.65"/>
  <circle cx="18" cy="18" r="2.6" fill="currentColor"/>
</svg>`

export function createLivePanel({stageEl,connect,disconnect,simulate,openPopover,notify}){
  const events=listeners()
  const pill=document.createElement('div')
  const popover=document.createElement('div')
  pill.id='livePill'
  pill.className='livePill paper'
  pill.hidden=true
  pill.innerHTML=`<button type="button" class="livePillBtn" data-live="togglePop" aria-expanded="false">
    <span class="liveDot" aria-hidden="true"></span>
    <span class="liveSpinner" aria-hidden="true">${MAGIC_SIGIL}</span>
    <span class="liveText">
      <strong class="liveTitle">${th('live.mcp')}</strong>
      <small class="liveSub">${th('live.waiting')}</small>
    </span>
  </button>
  <div class="liveShimmer" aria-hidden="true"><i></i></div>`
  stageEl?.appendChild(pill)

  popover.id='livePopover'
  popover.className='livePopover paper'
  popover.hidden=true
  stageEl?.appendChild(popover)

  events.on(pill,'click',e=>{
    if(e.target.closest('[data-live="togglePop"]'))openPopover()
  })
  events.on(popover,'click',e=>{
    const action=e.target.closest('[data-live]')?.dataset.live
    if(action==='connect')connect()
    else if(action==='disconnect')disconnect()
    else if(action==='simulate')simulate()
    else if(action==='copyUrl')copyLiveUrl()
    else if(action==='close')openPopover(false)
  })

  function render({connected,source,uiState,activeMessage,pending}){
    const visible=!!source||connected||uiState==='cooking'||uiState==='ready'||uiState==='error'
    pill.hidden=!visible
    pill.dataset.state=uiState
    const titleEl=pill.querySelector('.liveTitle')
    const subEl=pill.querySelector('.liveSub')
    if(uiState==='cooking'){
      titleEl.textContent=t('live.working')
      subEl.textContent=activeMessage||t('live.synthesizing')
    }else if(uiState==='ready'){
      titleEl.textContent=t('live.ready')
      subEl.textContent=activeMessage||t('live.updated')
    }else if(uiState==='error'){
      titleEl.textContent=t('live.aiError')
      subEl.textContent=activeMessage||t('live.log')
    }else if(connected){
      titleEl.textContent=t('live.mcp')
      subEl.textContent=pending?t('live.pending',{count:pending}):t('live.waiting')
    }else{
      titleEl.textContent=t('live.sync')
      subEl.textContent=t('live.disconnected')
    }
    const btn=pill.querySelector('.livePillBtn')
    btn?.setAttribute('aria-expanded',String(!popover.hidden))
  }

  // A connection event must not replace the live comparison or reset playback.
  function syncConnection(connected,source){
    popover.querySelector('.liveConnection').textContent=connected?t('live.connected'):source?t('live.connecting'):t('live.offline')
    const button=popover.querySelector<HTMLElement>('.livePopActions button')
    button.dataset.live=source?'disconnect':'connect'
    button.textContent=source?t('live.disconnect'):t('live.connect')
    button.classList.toggle('green',!source)
  }

  function toggle(force){
    popover.hidden=force===undefined?!popover.hidden:!force
    if(popover.hidden)return false
    if(!popover.firstElementChild)popover.innerHTML=`<header>
      <strong></strong>
      <button type="button" class="flat liveTest" data-live="simulate"></button>
      <span class="liveConnection" role="status"></span>
      <button type="button" class="flat" data-live="close">×</button>
    </header>
    <div class="livePopBody">
      <div class="livePopActions">
        <button type="button" class="action" data-live="connect"></button>
        <button type="button" class="action" data-live="copyUrl"></button>
      </div>
    </div>`
    localize()
    return true
  }

  function localize(){
    if(popover.hidden)return
    popover.querySelector('header strong').textContent=t('live.mcp')
    const test=popover.querySelector<HTMLElement>('.liveTest')
    test.title=t('live.testTip')
    test.textContent=t('live.test')
    popover.querySelector('[data-live="close"]').setAttribute('aria-label',t('live.close'))
    popover.querySelector('[data-live="copyUrl"]').textContent=t('live.copyLink')
  }

  function copyLiveUrl(){
    if(typeof location==='undefined')return
    const url=new URL(location.href)
    url.searchParams.set('live','1')
    const text=url.toString()
    if(navigator.clipboard?.writeText){
      navigator.clipboard.writeText(text).then(()=>notify?.(t('live.copiedLink'))).catch(()=>notify?.(text))
    }else{
      notify?.(text)
    }
  }

  return {
    popover,render,syncConnection,toggle,localize,
    get open(){return !popover.hidden},
    dispose(){
      events.dispose()
      popover.hidden=true
      pill.remove()
      popover.remove()
    }
  }
}
