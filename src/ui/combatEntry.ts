import {t} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'

const commands=new Set(['switch:context','workspace:context','combat','testResponse'])
const modifiers=new Set(['Shift','Control','Alt','AltGraph','Meta'])

// The standard notice overlaps the home footer on small screens. Keep
// long-running feedback in the selected workspace card while it is visible.
function showProgress(toast){
  const loading=t('combat.loading')
  const hint=document.querySelector('[data-act="workspace:context"] small')
  if(hint){
    const text=hint.textContent
    hint.setAttribute('role','status')
    hint.textContent=loading
    return ()=>{hint.textContent=text;hint.removeAttribute('role')}
  }
  toast(loading)
  return ()=>{
    const notice=document.querySelector<HTMLElement>('#notice')
    if(notice?.textContent===loading)notice.hidden=true
  }
}

// Keep the arena renderer, reactions and attack library out of the editor's
// initial graph. A warmed entry still opens synchronously inside the click.
export function createCombatEntry({session,selection,toast,load=()=>import('./combatStudio.js')}){
  const intent=listeners(),waiting=listeners()
  let startCombat,request,pending,timer,clearProgress
  function fetchModule(){
    return request??=load().then(module=>{
      startCombat=module.startCombat
      intent.dispose()
    },error=>{
      request=null
      throw error
    })
  }
  function warm(){
    return fetchModule().catch(()=>{ /* The explicit request can retry and report the error. */ })
  }
  function watch(){
    if(startCombat||!session.stage?.configureCombat)return
    function anticipate(event){
      if(request)return
      const action=event.target.closest?.('[data-act]')?.dataset.act
      if(commands.has(action))warm()
    }
    intent.on(document,'pointerover',anticipate)
    intent.on(document,'focusin',anticipate)
    // Opening the reaction parameters exposes "Try in Combat". Start the
    // import while the user reads these controls, also on touch screens.
    function reactionPanel(event){
      if(request||session.panel!=='params'||!session.state?.surfaceResponse)return
      if(globalThis.navigator?.connection?.saveData)return
      if(event.target.closest?.('[data-act]')?.dataset.act==='panel:params')warm()
    }
    intent.on(document,'click',reactionPanel)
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
    const active=()=>pending===current&&current()&&!session.disposed&&!session.working&&!session.warming&&!session.combat
    // A slow import must never pull the user out of a newer interaction.
    for(const type of ['pointerdown','click','input'])waiting.on(document,type,cancel,true)
    waiting.on(document,'keydown',event=>{if(!modifiers.has(event.key))cancel()},true)
    timer=setTimeout(()=>{if(active())clearProgress=showProgress(toast)},180)
    try{
      await fetchModule()
      if(!active())return
    }catch{
      if(active())toast(t('combat.loadFailed'))
      return
    }finally{
      if(pending===current)cancel()
    }
    open(startCombat)
  }
  function enter(open){
    cancel()
    if(startCombat)open(startCombat)
    else return openWhenReady(open)
  }
  function dispose(){
    intent.dispose()
    cancel()
  }
  return {warm,watch,enter,dispose}
}
