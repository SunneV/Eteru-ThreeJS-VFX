import {dashboard} from './dashboard.js'

declare global {
  interface Window {
    openai?:{
      widgetState?:unknown
      setWidgetState?(value:unknown):Promise<void>
      sendFollowUpMessage?(message:{title:string,prompt:string}):Promise<void>
    }
  }
  interface WindowEventMap {
    'openai:set_globals':CustomEvent<{globals?:{widgetState?:unknown}}>
  }
}

const send=typeof window.openai?.sendFollowUpMessage==='function'
const recent=new Set()
const versions=JSON.parse(document.querySelector('[data-versions]').textContent)

function current(saved){
  if(!saved)return
  const settings=saved.privateContent
  const keep=rows=>Object.fromEntries(Object.entries(rows??{}).filter(([key])=>
    Object.hasOwn(versions,key)&&settings?.versions?.[key]===versions[key]))
  return {modelContent:{shipReviews:keep(saved.modelContent?.shipReviews)},
    privateContent:{...settings,drafts:keep(settings?.drafts)}}
}

function save(state){
  if(!window.openai?.setWidgetState)return
  state.privateContent.versions=versions
  const pack=()=>JSON.stringify(state)
  // Decisions always take priority over old, unconfirmed edits.
  const encoder=new TextEncoder()
  for(const key of Object.keys(state.privateContent.drafts)){
    if(encoder.encode(pack()).length<16000)break
    delete state.privateContent.drafts[key]
  }
  const value=pack()
  recent.add(value)
  if(recent.size>12)recent.delete(recent.values().next().value)
  // Only send JSON values. Default view and pause settings can be undefined.
  window.openai.setWidgetState(JSON.parse(value)).catch(()=>recent.delete(value))
}
dashboard({
  initial:current(window.openai?.widgetState),
  save,
  record(){},
  shareLabel:send?'Przekaż oceny do czatu':'Kopiuj oceny',
  share:send?text=>window.openai.sendFollowUpMessage({
    title:'Przekazać oceny statków i uwagi do czatu?',
    prompt:'Zapisz poniższe oceny statków Eteru VFX. Poczekaj na moje dalsze polecenia przed zmianą modeli.\n\n'+text
  }):null,
  listen(apply){
    window.addEventListener('openai:set_globals',event=>{
      const globals=event.detail?.globals
      if(!globals||!Object.hasOwn(globals,'widgetState'))return
      const state=globals.widgetState
      if(!recent.delete(JSON.stringify(state)))apply(current(state))
    })
  }
})
