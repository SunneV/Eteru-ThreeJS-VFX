import {t,formatNumber} from '../i18n/runtime.js'
import {unit} from './units.js'

// Each comparison owns its temporary WebGL stages and its animation frame.
// Preserve playback when switching variants, but release GPU contexts on close.
export function createLiveComparison({root,preview,releasePreview}){
  let playing=true,progress=.32,raf,version=0,thumbnailUrl=''
  let canvas,second
  function newCanvas(split){
    const el=document.createElement('canvas')
    if(split)el.className='aiSecond'
    return el
  }
  function release(el){
    if(!el)return
    el.remove()
    releasePreview?.(el)
  }
  function stopFrame(){
    version++
    if(raf!=null)cancelAnimationFrame(raf)
    raf=null
    if(thumbnailUrl){URL.revokeObjectURL(thumbnailUrl);thumbnailUrl=''}
  }
  function stop(){
    stopFrame()
    releaseCanvases()
  }
  function releaseCanvases(){
    release(canvas)
    release(second)
    canvas=second=null
  }
  async function show(doc,other){
    canvas??=newCanvas(false)
    if(other)second??=newCanvas(true)
    else{release(second);second=null}
    canvas.setAttribute('aria-label',t('live.preview'))
    second?.setAttribute('aria-label',t('live.proposedVersion'))
    const target=root.querySelector('.aiFrame'),stamp=version
    const caption=target.querySelector('span')
    target.prepend(canvas)
    if(other)target.append(second)
    canvas.hidden=true
    if(second)second.hidden=true
    function fail(error){
      if(version!==stamp)return
      stop()
      caption.hidden=false
      caption.dataset.failed='true'
      caption.textContent=error.message
    }
    try{
      const [draw,compare]=await Promise.all([preview(canvas,doc,()=>version===stamp),
        other&&preview(second,other,()=>version===stamp)])
      if(version!==stamp)return
      canvas.hidden=false
      if(second)second.hidden=false
      caption.hidden=true
      const slider=root.querySelector('.aiScrub input'),label=root.querySelector('output')
      const duration=other?Math.min(doc.duration||3,other.duration||3):doc.duration||3
      let then=0
      function frame(ms){
        if(version!==stamp||!root.offsetHeight)return
        if(ms-then>=40){
          if(playing&&then)progress=(progress+Math.min(.1,(ms-then)/1000)/duration)%1
          then=ms
          slider.value=progress
          label.textContent=formatNumber(progress*duration,2,2)+unit(' s')
          try{
            draw(progress*duration)
            if(compare)compare(progress*duration)
          }catch(error){fail(error);return}
        }
        raf=requestAnimationFrame(frame)
      }
      frame(performance.now())
    }catch(error){fail(error)}
  }
  function thumbnail(row){
    if(row?.thumbnail&&row.thumbnail.length<560000){
      try{
        const pixels=Uint8Array.from(atob(row.thumbnail),c=>c.charCodeAt(0))
        thumbnailUrl=URL.createObjectURL(new Blob([pixels],{type:'image/png'}))
      }catch{thumbnailUrl=''}
    }
    return thumbnailUrl
  }
  return {
    stop,stopFrame,releaseCanvases,show,thumbnail,
    get currentThumbnail(){return thumbnailUrl},
    get playing(){return playing},
    get progress(){return progress},
    toggle(){playing=!playing;return playing},
    seek(value){progress=value;playing=false}
  }
}
