import {createLiveReview} from './liveReview.js'
import {toolLabel} from './liveChanges.js'

const LIVE_NS=['','_eteru_vfx','live'].join('/').replace('/_','/__')

function bytesToBase64Url(bytes){
  let bin=''
  for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i])
  const b64=typeof btoa==='function'?btoa(bin):Buffer.from(bytes).toString('base64')
  return b64.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

function base64UrlToBytes(str){
  const pad=str.length%4===0?'':'===='.slice(str.length%4)
  const b64=(str+pad).replaceAll('-','+').replaceAll('_','/')
  if(typeof atob==='function'){
    const bin=atob(b64)
    const out=new Uint8Array(bin.length)
    for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i)
    return out
  }
  return new Uint8Array(Buffer.from(b64,'base64'))
}

export function encodeDocHash(doc){
  const json=JSON.stringify(doc)
  const bytes=new TextEncoder().encode(json)
  return '#doc='+bytesToBase64Url(bytes)
}

export function decodeDocHash(hash){
  if(!hash||typeof hash!=='string')return null
  const clean=hash.startsWith('#')?hash.slice(1):hash
  const match=clean.match(/(?:^|&)(?:doc|import)=([^&]+)/)
  if(!match)return null
  const raw=match[1]
  try{
    if(raw.startsWith('%7B')||raw.startsWith('{')){
      return JSON.parse(decodeURIComponent(raw))
    }
    const bytes=base64UrlToBytes(decodeURIComponent(raw))
    return JSON.parse(new TextDecoder().decode(bytes))
  }catch{
    return null
  }
}

export function parseLiveEvent(rawData,eventType='live'){
  let payload={}
  if(typeof rawData==='string'){
    const trimmed=rawData.trim()
    if(!trimmed)return {state:eventType==='hello'?'idle':eventType,updatedAt:0}
    try{payload=JSON.parse(trimmed)}
    catch{payload={label:trimmed}}
  }else if(rawData&&typeof rawData==='object'){
    payload={...rawData}
  }
  let state=payload.state
  if(!state){
    if(eventType==='cooking'||eventType==='ready'||eventType==='error')state=eventType
    else if(eventType==='hello')state='idle'
    else state='idle'
  }
  return {
    state,
    history:Array.isArray(payload.history)?payload.history:null,
    id:payload.id,
    tool:payload.tool||'',
    label:payload.label||payload.message||payload.name||'',
    name:payload.name||'',
    ref:payload.ref||'',
    level:payload.level||'',
    doc:payload.doc||null,
    updatedAt:Number(payload.updatedAt||0),
    message:payload.message||payload.label||''
  }
}

export function localLiveHost(location,document){
  return /^https?:$/.test(location?.protocol)&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
    &&!!document?.querySelector('meta[name="eteru-live"][content="local"]')
}

export async function liveClientConfig(){
  if(!localLiveHost(globalThis.location,globalThis.document))return null
  const response=await fetch(LIVE_NS+'/config',{cache:'no-store',mode:'same-origin',redirect:'error',headers:{'X-Eteru-Studio':'setup'}})
  if(!response.ok)throw Error('Local setup unavailable')
  return response.json()
}

export function resolveLiveEndpoints(search=''){
  const params=new URLSearchParams(search)
  const relay=params.get('relay')?.trim()||''
  const autoConnect=params.get('live')==='1'||Boolean(relay)
  if(relay){
    let url
    try{url=new URL(relay)}catch{}
    if(!url||!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||!/^https?:$/.test(url.protocol)||url.username||url.password)
      return resolveLiveEndpoints()
    const base=relay.replace(/\/+$/,'')
    return {
      sseUrl:base,
      latestUrl:base.endsWith('/latest')?base:base+'/latest',
      autoConnect,
      relay
    }
  }
  return {
    sseUrl:LIVE_NS,
    latestUrl:LIVE_NS+'/latest',
    autoConnect,
    relay:''
  }
}

const MAGIC_SIGIL=`<svg class="liveSigil" viewBox="0 0 36 36" aria-hidden="true">
  <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.7"/>
  <circle cx="18" cy="18" r="10.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.85"/>
  <polygon points="18,4 28,25 8,25" fill="none" stroke="currentColor" stroke-width="1.25" opacity="0.85"/>
  <polygon points="18,32 28,11 8,11" fill="none" stroke="currentColor" stroke-width="1.15" opacity="0.65"/>
  <circle cx="18" cy="18" r="2.6" fill="currentColor"/>
</svg>`

export function createLiveBridge({stageEl,onDocument,onPlayback,snapshot,preview,cookingVfx,onStatusChange,notify,projects}={}){
  const available=localLiveHost(globalThis.location,globalThis.document)
  const endpoints=resolveLiveEndpoints(typeof location!=='undefined'?location.search:'')
  let source=null
  let connected=false
  let uiState='disconnected' // 'disconnected' | 'idle' | 'cooking' | 'ready' | 'error'
  let activeMessage=''
  let lastAppliedAt=0
  let readyTimer=null
  let simTimer=null
  let popOpen=false

  const pill=available?document.createElement('div'):null
  const popover=available?document.createElement('div'):null
  const review=available&&snapshot?createLiveReview({snapshot,preview,onDocument,onPlayback,notify,projects,
    libraryEndpoint:endpoints.relay?null:LIVE_NS+'/library',
    editorEndpoint:endpoints.relay?null:LIVE_NS+'/editor',update:renderPill}):null

  if(pill&&stageEl){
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
    stageEl.appendChild(pill)

    popover.id='livePopover'
    popover.className='livePopover paper'
    popover.hidden=true
    stageEl.appendChild(popover)

    pill.addEventListener('click',e=>{
      if(e.target.closest('[data-live="togglePop"]')){
        popOpen=!popOpen
        renderPopover()
      }
    })
    popover.addEventListener('click',e=>{
      const btn=e.target.closest('[data-live]')
      if(!btn)return
      const act=btn.dataset.live
      if(act==='connect'){connect();renderPopover()}
      else if(act==='disconnect'){disconnect();renderPopover()}
      else if(act==='simulate'){
        clearTimeout(simTimer)
        cookingVfx?.setState('cooking')
        simTimer=setTimeout(()=>cookingVfx?.triggerReveal(),1800)
      }
      else if(act==='copyUrl'){copyLiveUrl()}
      else if(act==='close'){popOpen=false;renderPopover();renderPill()}
    })
  }

  function renderPill(){
    if(!pill)return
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
      subEl.textContent=review?.pending?review.pending+' to review':'Waiting'
    }else{
      titleEl.textContent='Live Sync'
      subEl.textContent='Disconnected'
    }
    const btn=pill.querySelector('.livePillBtn')
    btn?.setAttribute('aria-expanded',String(popOpen))
    onStatusChange?.({connected,state:uiState,message:activeMessage})
  }

  function renderPopover(){
    if(!popover)return
    popover.hidden=!popOpen
    if(!popOpen){review?.stop();return}
    popover.innerHTML=`<header>
      <strong>Live MCP</strong>
      <button type="button" class="flat liveTest" data-live="simulate" title="Test the local activity animation">Test animation</button>
      <span class="liveConnection" role="status"></span>
      <button type="button" class="flat" data-live="close" aria-label="Close">×</button>
    </header>
    <div class="livePopBody">
      <div class="livePopActions">
        ${source
          ?'<button type="button" class="action" data-live="disconnect">Disconnect</button>'
          :'<button type="button" class="action green" data-live="connect">Connect Live</button>'}
        <button type="button" class="action" data-live="copyUrl">Copy Live link</button>
      </div>
    </div>`
    popover.querySelector('.liveConnection').textContent=connected?'Connected':source?'Connecting':'Offline'
    review?.mount(popover,connected)
    renderPill()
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
  function handlePayload(raw,eventType='live'){
    const msg=parseLiveEvent(raw,eventType)
    if(review&&msg.history)review.receive(msg.history)
    else if(review&&msg.doc)review.receive([{...msg,id:msg.id||String(msg.updatedAt)}])
    clearTimeout(readyTimer)
    if(msg.state==='cooking'){
      uiState='cooking'
      activeMessage=msg.tool?toolLabel(msg.tool):msg.label||'Composing VFX…'
      if(!review||snapshot()?.mode!=='creative')cookingVfx?.setState('cooking')
      renderPill()
      return
    }
    if(msg.state==='ready'){
      const isNew=msg.updatedAt>lastAppliedAt||Boolean(msg.doc)
      if(msg.updatedAt>lastAppliedAt)lastAppliedAt=msg.updatedAt
      if(isNew&&(msg.doc||msg.updatedAt>0)){
        uiState='ready'
        activeMessage=msg.doc?'Ready to review':toolLabel(msg.tool)
        if(!review||snapshot()?.mode!=='creative')cookingVfx?.triggerReveal()
        renderPill()
        readyTimer=setTimeout(()=>{
          uiState=connected?'idle':'disconnected'
          activeMessage=''
          renderPill()
        },2500)
      }else{
        uiState=connected?'idle':'disconnected'
        activeMessage=''
        renderPill()
      }
      return
    }
    if(msg.state==='error'){
      uiState='error'
      activeMessage=msg.label||'Live error'
      cookingVfx?.setState('idle')
      renderPill()
      readyTimer=setTimeout(()=>{
        uiState=connected?'idle':'disconnected'
        activeMessage=''
        renderPill()
      },3500)
      return
    }
    uiState=connected?'idle':'disconnected'
    activeMessage=''
    cookingVfx?.setState('idle')
    renderPill()
  }

  function connect(){
    if(!available||typeof EventSource==='undefined')return false
    if(source)return true
    uiState='connecting'
    activeMessage=''
    renderPill()
    try{
      const es=new EventSource(endpoints.sseUrl)
      source=es
      es.onopen=()=>{
        if(source!==es)return
        connected=true;uiState='idle'
        renderPill();renderPopover()
      }
      const bind=type=>es.addEventListener(type,ev=>handlePayload(ev.data,type))
      bind('live')
      bind('hello')
      bind('cooking')
      bind('ready')
      es.onmessage=ev=>handlePayload(ev.data,'live')
      es.addEventListener('error',ev=>{
        if(source!==es)return
        if(ev?.data)handlePayload(ev.data,'error')
        else{
          connected=false
          review?.stopSharing()
          if(es.readyState===2)source=null
          uiState=source?'reconnecting':'error'
          renderPill();renderPopover()
        }
      })
      return true
    }catch{
      disconnect()
      return false
    }
  }

  function disconnect(){
    review?.stopSharing()
    review?.stop()
    clearTimeout(readyTimer)
    clearTimeout(simTimer)
    if(source){
      source.close()
      source=null
    }
    connected=false
    uiState='disconnected'
    activeMessage=''
    cookingVfx?.setState('idle')
    renderPill()
  }

  function toggle(){
    if(source)disconnect()
    else connect()
    return !!source
  }

  function openPopover(force){
    if(!available)return
    popOpen=force!==undefined?Boolean(force):!popOpen
    renderPopover()
    if(!popOpen)renderPill()
  }


  if(available&&endpoints.autoConnect)connect()
  else renderPill()

  return {
    available,
    get pending(){return review?.pending||0},
    projectChanged:()=>review?.projectChanged(),
    connect,
    disconnect,
    toggle,
    openPopover,
    get popOpen(){return popOpen},
    handlePayload,
    get connected(){return connected},
    get state(){return uiState},
    get endpoints(){return endpoints},
    dispose(){
      disconnect()
      pill?.remove()
      popover?.remove()
    }
  }
}
