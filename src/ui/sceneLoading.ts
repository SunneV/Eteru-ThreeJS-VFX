import {onLanguageChange,t} from '../i18n/runtime.js'
import {catalogTitle} from '../i18n/catalogText.js'
import {sceneLabel} from './sceneText.js'
import {stillFor} from './thumbs.js'

const phases={
  scene:'scenes.loadingScene',
  shaders:'scenes.compiling',
  upload:'scenes.uploading',
  frame:'scenes.drawing'
}

// Report completed stages, not an estimate of GPU time. A replacement
// can own the same loader before its predecessor's promise settles.
function showLoader(loader,{name=undefined,entry=undefined,effect,compact}){
  loader.classList.toggle('effectSwitch',!!compact)
  loader.innerHTML='<div class="sceneLoading"><span class="loadMark" aria-hidden="true"></span>'+
    '<b></b><div role="status" aria-live="polite"></div><progress></progress></div>'
  const panel=loader.firstElementChild
  const mark=panel.querySelector('.loadMark')
  const status=panel.querySelector('[role="status"]')
  const bar=panel.querySelector('progress')
  const steps=Object.keys(phases)
  bar.max=steps.length
  let current='scene',poster
  function progress(phase){
    current=phase
    const index=steps.indexOf(phase)
    const label=effect&&index===0?'navigation.loading':phases[phase]
    status.textContent=t('scenes.progress',{phase:t(label),step:index+1,total:steps.length})
    bar.value=index
    if(poster)return
    const url=entry?'./assets/stills/studio/'+entry.id+'.png':stillFor(effect)
    if(!url)return
    poster=loader.ownerDocument.createElement('img')
    poster.alt=''
    poster.onerror=()=>poster.remove()
    poster.src=url
    mark.appendChild(poster)
  }
  function translate(){
    const title=effect?catalogTitle(effect):name?sceneLabel(entry,name):t('scenes.scene')
    panel.querySelector('b').textContent=title
    bar.setAttribute('aria-label',effect?title:t('scenes.preparation'))
    progress(current)
  }
  translate()
  const offLanguage=onLanguageChange(translate)
  loader.hidden=false
  function close(){
    offLanguage()
    if(loader.firstElementChild!==panel)return
    loader.hidden=true
    loader.classList.remove('effectSwitch')
    loader.replaceChildren()
  }
  const result={progress,close}
  return result as typeof result & {id?:string}
}

export async function withSceneLoader(loader,options,load){
  const panel=showLoader(loader,options)
  try{return await load(panel.progress)}
  finally{panel.close()}
}

// Keep the same panel through the module fetch, setup and first GPU draw.
// A resident effect skips the panel entirely on a return visit.
export function createPreviewLoading(loader,{session,clock,sound,toast}){
  let pending
  function close(){
    pending?.close()
    pending=null
  }
  function begin(effect,direct=false){
    close()
    const panel=showLoader(loader,{effect,compact:!direct})
    panel.id=effect.id
    pending=panel
    return ()=>{if(pending===panel)close()}
  }
  async function warmPreview(){
    const {stage,state}=session
    const panel=pending??showLoader(loader,{effect:state,compact:true})
    pending=null
    try{
      sound.stop()
      clock.now=0
      await stage.prewarm(panel.progress,clock.time)
    }catch(error){
      if(!session.disposed)toast(t('scenes.effectFailed',{error:error.message}))
    }finally{panel.close()}
  }
  return {begin,close,warmPreview,get waiting(){return !!pending&&pending.id!==session.state.id}}
}
