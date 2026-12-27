import {dashboard} from './dashboard.js'

const send=typeof window.openai?.sendFollowUpMessage==='function'
const recent=new Set()
function save(state){
  if(!window.openai?.setWidgetState)return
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
  window.openai.setWidgetState(state).catch(()=>{})
}
dashboard({
  initial:window.openai?.widgetState,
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
      if(!recent.delete(JSON.stringify(state)))apply(state)
    })
  }
})
