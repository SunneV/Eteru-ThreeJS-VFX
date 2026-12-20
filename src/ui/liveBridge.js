import {createLivePanel} from './livePanel.js'
import {createLiveReview} from './liveReview.js'
import {toolLabel} from './liveChanges.js'

import {localLiveHost,resolveLiveEndpoints,parseLiveEvent,LIVE_NS} from './liveProtocol.js'
import {openLiveStream} from './liveStream.js'
export {encodeDocHash,decodeDocHash,parseLiveEvent,localLiveHost,liveClientConfig,resolveLiveEndpoints} from './liveProtocol.js'

export function createLiveBridge({stageEl,onDocument,onPlayback,snapshot,preview,releasePreview,cookingVfx,onStatusChange,notify,projects}={}){
  const available=localLiveHost(globalThis.location,globalThis.document)
  const endpoints=resolveLiveEndpoints(typeof location!=='undefined'?location.search:'')
  let source=null
  let connected=false
  let uiState='disconnected' // 'disconnected' | 'idle' | 'cooking' | 'ready' | 'error'
  let activeMessage=''
  let lastAppliedAt=0
  let readyTimer=null
  let simTimer=null

  const panel=available?createLivePanel({stageEl,connect,disconnect,simulate,openPopover,notify}):null
  const review=available&&snapshot?createLiveReview({snapshot,preview,releasePreview,onDocument,onPlayback,notify,projects,
    libraryEndpoint:endpoints.relay?null:LIVE_NS+'/library',
    editorEndpoint:endpoints.relay?null:LIVE_NS+'/editor',update:renderPill}):null

  function simulate(){
    clearTimeout(simTimer)
    cookingVfx?.setState('cooking')
    simTimer=setTimeout(()=>cookingVfx?.triggerReveal(),1800)
  }

  function renderPill(){
    if(!panel)return
    panel.render({source,connected,uiState,activeMessage,pending:review?.pending})
    onStatusChange?.({connected,state:uiState,message:activeMessage})
  }

  function resetStatus(){
    uiState=connected?'idle':'disconnected'
    activeMessage=''
    renderPill()
  }

  function syncConnection(){
    if(!panel?.open)return
    panel.syncConnection(connected,source)
    review?.setConnected(connected)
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
        readyTimer=setTimeout(resetStatus,2500)
      }else resetStatus()
      return
    }
    if(msg.state==='error'){
      uiState='error'
      activeMessage=msg.label||'Live error'
      cookingVfx?.setState('idle')
      renderPill()
      readyTimer=setTimeout(resetStatus,3500)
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
      source=openLiveStream(endpoints.sseUrl,{
        receive:handlePayload,
        ready(){
          connected=true
          uiState='idle'
          renderPill()
          syncConnection()
        },
        disconnected(terminal){
          connected=false
          review?.stopSharing()
          if(terminal)source=null
          uiState=source?'reconnecting':'error'
          renderPill()
          syncConnection()
        }
      })
      syncConnection()
      return true
    }catch{
      disconnect()
      return false
    }
  }

  function disconnect(){
    review?.stopSharing()
    if(!panel?.open)review?.stop()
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
    syncConnection()
  }

  function toggle(){
    if(source)disconnect()
    else connect()
    return !!source
  }

  function openPopover(force){
    if(!panel)return
    if(panel.toggle(force)){
      review?.mount(panel.popover,connected)
      syncConnection()
    }else review?.stop()
    renderPill()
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
    get popOpen(){return panel?.open??false},
    handlePayload,
    get connected(){return connected},
    get state(){return uiState},
    get endpoints(){return endpoints},
    dispose(){
      panel?.dispose()
      disconnect()
      review?.dispose()
    }
  }
}
