import {onLanguageChange,t} from '../i18n/runtime.js'
import {sceneLabel} from './sceneText.js'

const phases={
  scene:'scenes.loadingScene',
  shaders:'scenes.compiling',
  upload:'scenes.uploading',
  frame:'scenes.drawing'
}

// The stages describe actual work. Their durations depend on the GPU.
export async function withSceneLoader(loader,{name,entry},load){
  loader.innerHTML='<div class="sceneLoading"><b></b><div role="status" aria-live="polite"></div>'+
    '<progress></progress></div>'
  const panel=loader.firstElementChild
  if(entry){
    const preview=loader.ownerDocument.createElement('img')
    preview.alt=''
    preview.onerror=()=>preview.remove()
    preview.src='./assets/stills/studio/'+entry.id+'.png'
    panel.prepend(preview)
  }
  const status=panel.querySelector('[role="status"]')
  const bar=panel.querySelector('progress')
  const steps=Object.keys(phases)
  bar.max=steps.length
  let current='scene'
  function progress(phase){
    current=phase
    const step=steps.indexOf(phase)+1
    status.textContent=t('scenes.progress',{phase:t(phases[phase]),step,total:steps.length})
    bar.value=step
  }
  function translate(){
    panel.querySelector('b').textContent=name?sceneLabel(entry,name):t('scenes.scene')
    bar.setAttribute('aria-label',t('scenes.preparation'))
    progress(current)
  }
  translate()
  const offLanguage=onLanguageChange(translate)
  loader.hidden=false
  try{
    return await load(progress)
  }finally{
    offLanguage()
    loader.hidden=true
    loader.replaceChildren()
  }
}
