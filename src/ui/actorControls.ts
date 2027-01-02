import {t} from '../i18n/runtime.js'
import {manualControlEnabled,practiceInput} from './practice.js'

// Practice temporarily borrows the active actor and playhead. Restore the
// exact rail, time and visibility when a command exits manual control.
export function createActorControls({session,clock,preview,dialogs,view,catalog,selection,edit}){
  const {rail}=catalog
  function applyPreviewMode(){
    preview.apply(session.stage,session.practice)
    if(document.querySelector('#score'))view.rebuildTrack()
    view.refreshNodes()
    view.syncStudioBar()
    session.stage?.invalidate?.()
  }
  function activateContext(enabled){
    preview.enable(enabled)
    applyPreviewMode()
  }
  function startContext(id,enabled,mode='auto',weapon=null){
    dialogs.closeModal()
    preview.start(enabled,mode,weapon)
    if(!enabled)session.stage.setPreviewActor?.('off')
    selection.selectEffect(id,false,true)
  }
  function endPractice(){
    const {practice,stage}=session
    if(!practice)return
    practice.cancel()
    session.practice=null
    document.body.classList.remove('practicing')
    stage.setPractice(null)
    preview.enable(practice.priorActors,false)
    applyPreviewMode()
    rail.toggle(practice.railVisible)
    clock.time=practice.priorTime
    clock.playing=practice.priorPlaying
    clock.now=0
    view.syncHud()
  }
  function startPractice(){
    const {stage}=session
    if(!manualControlEnabled||session.currentDoc||!stage.setPractice)return
    dialogs.closeModal()
    session.practice=Object.assign(practiceInput(),{
      railVisible:rail.visible,priorTime:clock.time,priorPlaying:clock.playing,priorActors:preview.enabled
    })
    preview.enable(true,false)
    applyPreviewMode()
    if(!stage.getPreviewBinding()){endPractice();return}
    rail.toggle(false)
    session.panel=''
    view.renderPanel()
    document.body.classList.add('practicing')
    stage.setPractice(session.practice.frame)
    clock.time=clock.now=0
    clock.playing=false
    view.syncHud()
  }
  const actions={
    context(){dialogs.showModal('context',t('encounter.context'),'layers',preview.options(session.state))},
    tryFx({key,value}){startContext(+key,value!=='off','auto',value==='off'?null:value)},
    'motion equip encounter distance'({name,key}){
      if(!preview.choose(session.state,name,key))return
      dialogs.closeModal()
      activateContext(key!=='off')
      if(session.panel==='params')view.renderPanel()
      clock.time=clock.now=0
      clock.playing=true
      view.syncHud()
    },
    volley({key,value,action}){
      const update=preview.volley(session.state,key,value)
      if(!update)return
      if(update.refresh)applyPreviewMode()
      edit(update.patch)
      document.querySelector<HTMLElement>('#editor [data-act="'+action+'"]')?.focus({preventScroll:true})
    },
    payload({key}){edit({payload:key})},
    toggleActor(){
      activateContext(!preview.enabled)
      if(session.panel==='params')view.renderPanel()
    },
    salvo({key}){
      const {state}=session
      const partial=key==='focus'?{pattern:'barrage',aim:'focus',cadenceMode:'jitter'}
        :key==='scatter'?{pattern:'barrage',aim:'scatter',cadenceMode:'jitter'}
        :{pattern:'pincer',aim:'cluster',cadenceMode:'salvos'}
      clock.time=0
      clock.playing=true
      edit({...partial,count:state.count===1?8:state.count,interval:state.interval||.126,
        seed:crypto.getRandomValues(new Uint32Array(1))[0]})
    }
  }
  return {
    actions,applyPreviewMode,startContext,startPractice,endPractice,
    disable(){if(preview.enabled)activateContext(false)}
  }
}
