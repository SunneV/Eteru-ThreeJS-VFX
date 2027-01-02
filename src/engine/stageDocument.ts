import {createComposition} from '../core/compose.js'
import {compileScene,instantiateScene} from '../core/scene.js'
import {sceneMist} from './sceneMist.js'

// The stage owns an instance only after its renderer-specific passes attach.
export function loadStageDocument(doc,{providers,settings,style,scene,renderer,quality}){
  const lod=settings.lod==='auto'?0:Number(settings.lod||0)
  if(doc.level==='scene'){
    const schedule=compileScene(doc,{actorSolver:providers.actorSolver})
    const mist=sceneMist(renderer,quality,schedule)
    let instance
    try{
      instance=instantiateScene(schedule,{
        mist,createActor:providers.createActor,createStage:providers.createStage,
        settings,style,lod,quality,palette:doc.palette??settings.colors
      })
    }catch(error){
      mist?.dispose()
      throw error
    }
    scene.add(instance.group)
    return {instance,mode:'scene',blockCamera:null}
  }

  const instance:ReturnType<typeof createComposition> & {atmosphere?:unknown}=createComposition(doc,{settings,style,lod})
  scene.add(instance.group)
  let blockCamera=null
  try{
    instance.group.traverse(o=>{if(o.userData.blockCamera&&!blockCamera)blockCamera=o})
    instance.atmosphere=blockCamera?.userData.attachMist?.(renderer,quality)
  }catch(error){
    instance.dispose()
    throw error
  }
  return {instance,mode:'composition',blockCamera}
}
