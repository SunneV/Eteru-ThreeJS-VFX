import {isFilm} from './look.js'
import {compositionShot} from './impactMotion.js'
import {loadStageDocument} from './stageDocument.js'

export function stageDocuments(state,context,{environment,ensureFilm,setQuality,reset}){
  const {scene,camera,renderer,providers,backdrop,combatPreviews}=context
  const {glow,applyBackdrop}=backdrop

  // Three releases a shader program with its last material. Keep the
  // outgoing cast detached until the incoming cast has drawn once.
  function releaseOutgoing(){
    if(!state.outgoing)return
    const key=state.outgoing.previewKey
    if(key&&!state.outgoing.atmosphere)combatPreviews.put(key,state.outgoing,state.outgoing.plan.config.type)
    else state.outgoing.dispose()
    state.outgoing=null
  }

  function configureDoc(doc,s=state.settings,take=null,preserveView=false){
    if(state.disposed)throw Error('Stage has closed')
    state.warming?.abort()
    state.blockCamera=null
    if(!preserveView||state.clipShot&&JSON.stringify(doc.cameraTrack)!==JSON.stringify(state.sceneRef?.cameraTrack))state.manualFrame=false
    state.clipShot=doc.level==='composition'?compositionShot(doc):null
    const keepOrbit=preserveView&&state.docMode===(take?'combat':doc.level)
    const prevStyle=state.style
    state.sceneRef=doc
    releaseOutgoing()
    if(!take)combatPreviews.clear()
    if(take&&state.docMode==='combat'){
      state.outgoing=state.sceneDoc
      state.outgoing.group.removeFromParent()
    }else state.sceneDoc?.dispose()
    state.sceneDoc=null
    state.docMode=null
    if(state.fx?.group){state.fx.group.visible=true;state.fx.group.position.set(0,0,0)}
    if(state.previewActor?.group)state.previewActor.group.visible=false
    state.settings={...state.settings,...s}
    state.style=state.settings.style??'cinematic'
    state.cinematic=isFilm(state.style)
    if(!state.world||prevStyle!==state.style)environment()
    if(doc.level==='scene'||take)ensureFilm()
    if(doc.palette?.[1])glow.color.set(doc.palette[1])
    const hallScale=Math.max(1,Number(doc.stage?.params?.hallScale??1))
    const stageFog=doc.stage?.preset==='meadow-aqueduct'?2.4:(hallScale>1.2?Math.min(2.6,hallScale):1)
    const fogScale=Math.max(1,(take?.plan?.config?.distance??0)/12,Number(doc.stage?.params?.fogScale??stageFog))
    const backdropPreset=take?.sky?'space':doc.stage?.preset
    applyBackdrop(state.settings.mood||'night',state.settings.platform,fogScale,backdropPreset,!!take&&!take.sky,doc.stage?.params)
    camera.far=(doc.stage?.params?.wide??1)>1?900:260
    if(state.settings.quality!==state.quality)setQuality(state.settings.quality||'auto')
    backdrop.setDocument(true)
    if(state.fx?.group)state.fx.group.visible=false
    if(!keepOrbit)state.userOrbit=false
    try{
      if(take){
        state.sceneDoc=take
        take.attachRenderer?.(renderer,state.quality,state.outgoing)
        state.docMode='combat'
        scene.add(take.group)
      }else{
        const loaded=loadStageDocument(doc,{providers,settings:state.settings,style:state.style,scene,renderer,quality:state.quality})
        state.sceneDoc=loaded.instance
        state.docMode=loaded.mode
        state.blockCamera=loaded.blockCamera
        if(state.docMode==='composition'&&state.sceneDoc.atmosphere)ensureFilm()
      }
    }catch(error){
      clearDoc()
      throw error
    }
    if(!keepOrbit)reset()
    state.changed=true
    return state.sceneDoc
  }
  function clearDoc(){
    if(state.disposed)return
    state.warming?.abort()
    releaseOutgoing()
    combatPreviews.clear()
    if(state.sceneDoc){state.sceneDoc.dispose();state.sceneDoc=null}
    state.docMode=state.sceneRef=state.blockCamera=state.clipShot=null
    if(state.fx?.group){state.fx.group.visible=true;state.fx.group.position.set(0,0,0)}
    if(state.previewActor?.group)state.previewActor.group.visible=true
    backdrop.setDocument(false)
    applyBackdrop(state.settings.mood||'night',state.settings.platform)
    reset()
    state.changed=true
  }
  return {configureDoc,clearDoc,releaseOutgoing}
}
