import {t} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'

import {activeGame,games} from './games.js'

const modifiers=new Set(['Shift','Control','Alt','AltGraph','Meta'])

function showProgress(toast,game){
  const loading=t('workspace.gameLoading',{game:game.title})
  const hint=document.querySelector('[data-act="workspace:'+game.key+'"] small')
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

// Warm only the hovered game. The collection tile never imports a game.
export function createGameEntry(game,{session,selection,toast,load=game.load}){
  const commands=new Set(['switch:'+game.key,'workspace:'+game.key,game.key])
  const intent=listeners(),waiting=listeners()
  let startGame,request,pending,timer,clearProgress
  function fetchModule(){
    return request??=load().then(module=>{
      if(typeof module[game.start]!=='function')throw Error('Missing game entry '+game.start)
      startGame=module[game.start]
      intent.dispose()
    }).catch(error=>{
      request=null
      throw error
    })
  }
  function warm(){
    return fetchModule().catch(()=>{ /* The explicit click retries and reports the error. */ })
  }
  function watch(){
    if(startGame||globalThis.navigator?.connection?.saveData)return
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
    const active=()=>pending===current&&current()&&!session.disposed&&!session.working&&!session.warming&&!activeGame(session)&&!session.combat
    for(const type of ['pointerdown','click','input'])waiting.on(document,type,cancel,true)
    waiting.on(document,'keydown',event=>{if(!modifiers.has(event.key))cancel()},true)
    timer=setTimeout(()=>{if(active())clearProgress=showProgress(toast,game)},180)
    try{
      await fetchModule()
      if(!active())return
    }catch{
      if(active())toast(t('workspace.gameUnavailable',{game:game.title}))
      return
    }finally{
      if(pending===current)cancel()
    }
    open(startGame)
  }
  function enter(open){
    cancel()
    if(startGame)open(startGame)
    else return openWhenReady(open)
  }
  function dispose(){
    intent.dispose()
    cancel()
  }
  return {warm,watch,enter,dispose,get ready(){return !!startGame}}
}

// Keep the existing programmatic entry for direct Survival integrations.
export const createSurvivalEntry=options=>createGameEntry(games.find(game=>game.key==='survival'),options)
