import {createRail} from './rail.js'
import {createSpellReview,studies} from './spellReview.js'
import {createJsIndex} from './jsIndex.js'
import {createGallery} from './gallery.js'
import {createLibrary} from './library.js'
import {createSavedSceneCatalog} from './sceneCatalog.js'
import {createSceneEffects} from './sceneEffects.js'
import {loadBakedStills,disposeThumbs,deferThumbs} from './thumbs.js'
import {artFor,btn} from './editorButtons.js'

export const firstStudyId=studies[0]?.id

// The rail and the code index suppress the highlight while editing a
// document. The main library still needs the underlying preset settings.
export function createEditorCatalog({events,dialog,panels,railRoot,reviewRoot,read,currentScene,play,
  icon,esc,showModal,toast,anticipate,select,choose,seek,replay}){
  let disposed=false,playing=true,hover=false,focus=false
  const schedule=()=>deferThumbs(playing&&!hover&&!focus)
  function playback(value){
    if(value===playing)return
    playing=value
    schedule()
  }
  schedule()
  // Explicit browsing takes precedence over passive playback.
  events.on(panels,'pointerenter',()=>{hover=true;schedule()})
  events.on(panels,'pointerleave',()=>{hover=false;schedule()})
  events.on(panels,'focusin',()=>{focus=true;schedule()})
  events.on(panels,'focusout',()=>{focus=false;schedule()})
  function getCurrent(){
    const {state,currentDoc,fav,recent}=read()
    return {state:currentDoc?{...state,id:null}:state,fav,recent}
  }
  const rail=createRail({root:railRoot,getCurrent,esc,select,icon,anticipate:id=>anticipate?.(id,false,'search')})
  for(const name of ['pointerover','focusin'])events.on(panels,name,e=>{
    const row=e.target.closest('[data-rail-id],[data-study]')
    if(!row||row.contains(e.relatedTarget))return
    const study=row.dataset.study
    if(study!==undefined)anticipate(studies[+study].id,true)
    else anticipate(+row.dataset.railId)
  })
  const review=createSpellReview({root:reviewRoot,notify:toast,choose,seek,replay})
  const jsIndex=createJsIndex({dialog,showModal,getCurrent,esc,icon})
  const frames3d=createGallery({dialog,btn,showModal,esc})
  const library=createLibrary({dialog,btn,showModal,getCurrent:read,esc,artFor})
  const sceneEffects=createSceneEffects({dialog,showModal,esc})
  const sceneCatalog=createSavedSceneCatalog({dialog,showModal,esc,current:currentScene,play})

  function closeDialog(modal){
    if(modal==='sceneFx')sceneEffects.close()
    if(modal==='catalog')library.close()
  }
  function localize(){
    const {modal}=read()
    rail.localize()
    review.localize?.()
    if(modal==='catalog')library.localize()
    if(modal==='jsIndex')jsIndex.localize?.()
    if(modal==='gallery'||modal==='frameDetail')frames3d.localize?.()
  }
  function loadStills(){
    loadBakedStills().then(()=>{
      if(disposed)return
      const {modal}=read()
      if(rail.visible)rail.refresh()
      if(modal==='catalog')library.refresh()
      if(modal==='gallery')frames3d.gallery(true)
    }).catch(()=>{ /* Generated thumbnails remain available without baked stills. */ })
  }
  function dispose(){
    if(disposed)return
    disposed=true
    jsIndex.dispose()
    frames3d.dispose()
    rail.dispose()
    review.dispose()
    library.dispose()
    disposeThumbs()
    sceneCatalog.dispose()
    sceneEffects.close()
  }
  return {rail,review,jsIndex,frames3d,library,sceneEffects,sceneCatalog,closeDialog,localize,loadStills,playback,dispose}
}
