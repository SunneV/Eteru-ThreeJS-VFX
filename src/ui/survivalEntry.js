import {t} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'

const commands=new Set(['switch:survival','workspace:survival','survival'])
const modifiers=new Set(['Shift','Control','Alt','AltGraph','Meta'])

function showProgress(toast){
  const loading=t('navigation.loadingEteruSurvival')
  const hint=document.querySelector('[data-act="workspace:survival"] small')
  if(hint){
    const text=hint.textContent
    hint.setAttribute('role','status')
    hint.textContent=loading
    return ()=>{hint.textContent=text;hint.removeAttribute('role')}
  }
  toast(loading)
  return ()=>{
    const notice=document.querySelector('#notice')
    if(notice?.textContent===loading)notice.hidden=true
  }
}

// Keep the Survival game engine out of the editor's initial bundle graph.
// Hovering or focusing the workspace card warms the chunk ahead of click.
export function createSurvivalEntry({session,selection,toast,load=()=>import('../survival/studio.js')}){
  const intent=listeners(),waiting=listeners()
  let startSurvival,request,pending,timer,clearProgress
  function fetchModule(){
    return request??=load().then(module=>{
      startSurvival=module.startSurvival
      intent.dispose()
    },error=>{
      request=null
      throw error
    })
  }
  function warm(){
    return fetchModule().catch(()=>{ /* The explicit click retries and reports the error. */ })
  }
  function watch(){
    if(startSurvival)return
    function anticipate(event){
      if(request)return
      const action=event.target.closest?.('[data-act]')?.dataset.act
      if(commands.has(action))warm()
    }
    intent.on(document,'pointerover',anticipate)
    intent.on(document,'focusin',anticipate)
  }
  function cancel(){
    if(!pending)return
    pending=null
    waiting.dispose()
    clearTimeout(timer)
    clearProgress?.()
    clearProgress=null
  }
  async function openWhenReady(open){
    const current=selection.begin(cancel)
    pending=current
    const active=()=>pending===current&&current()&&!session.disposed&&!session.working&&!session.warming&&!session.survival
    for(const type of ['pointerdown','click','input'])waiting.on(document,type,cancel,true)
    waiting.on(document,'keydown',event=>{if(!modifiers.has(event.key))cancel()},true)
    timer=setTimeout(()=>{if(active())clearProgress=showProgress(toast)},180)
    try{
      await fetchModule()
      if(!active())return
    }catch{
      if(active())toast(t('navigation.couldNotLoadEteruSurvivalTryAgain'))
      return
    }finally{
      if(pending===current)cancel()
    }
    open(startSurvival)
  }
  function enter(open){
    cancel()
    if(startSurvival)open(startSurvival)
    else return openWhenReady(open)
  }
  function dispose(){
    intent.dispose()
    cancel()
  }
  return {warm,watch,enter,dispose,get ready(){return !!startSurvival}}
}
