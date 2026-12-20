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
      <strong class="liveTitle">Live MCP</strong>
      <small class="liveSub">Waiting</small>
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
      titleEl.textContent='AI working'
      subEl.textContent=activeMessage||'Synthesizing VFX...'
    }else if(uiState==='ready'){
      titleEl.textContent='AI Ready'
      subEl.textContent=activeMessage||'Scene updated'
    }else if(uiState==='error'){
      titleEl.textContent='AI Error'
      subEl.textContent=activeMessage||'Check MCP log'
    }else if(connected){
      titleEl.textContent='Live MCP'
      subEl.textContent=pending?pending+' to review':'Waiting'
    }else{
      titleEl.textContent='Live Sync'
      subEl.textContent='Disconnected'
    }
    const btn=pill.querySelector('.livePillBtn')
    btn?.setAttribute('aria-expanded',String(!popover.hidden))
  }

  // A connection event must not replace the live comparison or reset playback.
  function syncConnection(connected,source){
    popover.querySelector('.liveConnection').textContent=connected?'Connected':source?'Connecting':'Offline'
    const button=popover.querySelector('.livePopActions button')
    button.dataset.live=source?'disconnect':'connect'
    button.textContent=source?'Disconnect':'Connect Live'
    button.classList.toggle('green',!source)
  }

  function toggle(force){
    popover.hidden=force===undefined?!popover.hidden:!force
    if(popover.hidden)return false
    if(!popover.firstElementChild)popover.innerHTML=`<header>
      <strong>Live MCP</strong>
      <button type="button" class="flat liveTest" data-live="simulate" title="Test the local activity animation">Test animation</button>
      <span class="liveConnection" role="status"></span>
      <button type="button" class="flat" data-live="close" aria-label="Close">×</button>
    </header>
    <div class="livePopBody">
      <div class="livePopActions">
        <button type="button" class="action" data-live="connect"></button>
        <button type="button" class="action" data-live="copyUrl">Copy Live link</button>
      </div>
    </div>`
    return true
  }

  function copyLiveUrl(){
    if(typeof location==='undefined')return
    const url=new URL(location.href)
    url.searchParams.set('live','1')
    const text=url.toString()
    if(navigator.clipboard?.writeText){
      navigator.clipboard.writeText(text).then(()=>notify?.('Copied ?live=1 URL')).catch(()=>notify?.(text))
    }else{
      notify?.(text)
    }
  }

  return {
    popover,render,syncConnection,toggle,
    get open(){return !popover.hidden},
    dispose(){
      events.dispose()
      popover.hidden=true
      pill.remove()
      popover.remove()
    }
  }
}
