const phases={
  scene:'Loading scene',
  shaders:'Compiling shaders',
  upload:'Uploading textures and geometry',
  frame:'Drawing the first frame'
}

// The stages describe actual work. Their durations depend on the GPU.
export async function withSceneLoader(loader,{name,entry},load){
  loader.innerHTML='<div class="sceneLoading"><b></b><div role="status" aria-live="polite"></div>'+
    '<progress aria-label="Scene preparation"></progress></div>'
  const panel=loader.firstElementChild
  panel.querySelector('b').textContent=name||'Scene'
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
  function progress(phase){
    const step=steps.indexOf(phase)+1
    status.textContent=phases[phase]+' · '+step+' of '+steps.length
    bar.value=step
  }
  progress('scene')
  loader.hidden=false
  try{
    return await load(progress)
  }finally{
    loader.hidden=true
    loader.replaceChildren()
  }
}
