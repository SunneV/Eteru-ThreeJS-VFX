import '../kinds.js'
import * as T from 'three'
import {createStageCapture} from './stageCapture.js'
import {previewCache} from './cache.js'
import {stageViewport} from './stageViewport.js'
import {stageEnvironment} from './stageEnvironment.js'
import {stagePreview} from './stagePreview.js'
import {stageDocuments} from './stageDocuments.js'
import {stagePlayback} from './stagePlayback.js'

const providers={createActor:null,createStage:null,actorSolver:null,planActorBinding:null,whenAssetsReady:null}
export function registerSceneProviders(next={}){Object.assign(providers,next)}

// Preview and document controllers exchange the active subject and camera
// through one per-canvas state. Neither owns the renderer or the overlays.
function stageState(settings){
  return {
    settings,disposed:false,warming:null,world:null,film:null,cinematic:undefined,
    style:undefined,nearView:false,quality:undefined,changed:true,
    fx:null,prepareSelection:false,cold:true,prepared:new WeakSet(),subject:null,previewActor:null,previewBinding:null,practice:null,
    docMode:null,sceneDoc:null,sceneRef:null,outgoing:null,debugOverlay:null,cookingOverlay:null,
    userOrbit:false,clipShot:null,manualFrame:false,blockCamera:null,lastPose:null
  }
}

export function createStage(canvas,initial) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.035,260)
  const state=stageState(initial)
  const output=stageEnvironment(state,{scene,camera,renderer})
  const {direct,backdrop,environment,ensureFilm,render}=output
  const {dais,studio,glow}=backdrop
  const modest=(globalThis.navigator?.deviceMemory??8)<=4
  const cache=previewCache(modest?{count:3,limit:19*1024*1024}:{count:10})
  const combatPreviews=previewCache({count:modest?3:8,limit:(modest?8:20)*1024*1024})

  function draw(t,dt,running) {
    if(state.disposed)return
    if(!captureSession.active)(view.flight.active?view.flight:navigation).step(dt)
    const moved=controls.update()
    if(!running&&!state.changed&&!moved)return
    viewport.adjustResolution(dt,running)
    renderFrame(t)
    state.changed=false
  }

  const viewport=stageViewport(state,{canvas,scene,camera,renderer,glow,render,capturing:()=>captureSession.active})
  const {view,resize,reset,setQuality,cameraTool,resumeShot,cameraFrame,setShot}=viewport
  const {controls,navigation,magnify}=view
  const captureSession=createStageCapture({
    canvas,renderer,scene,camera,controls,resize,reset,
    state:()=>({
      layers:[dais,state.world.group,studio,state.sceneDoc?.sky].filter(Boolean),cinematic:state.cinematic,userOrbit:state.userOrbit,
      sceneDoc:state.sceneDoc,previewBinding:state.previewBinding,docMode:state.docMode,fx:state.fx
    }),
    renderFrame:(t,transparent)=>renderFrame(t,transparent)
  })
  const {capture,beginCapture}=captureSession
  const context={scene,camera,renderer,view,controls,direct,backdrop,cache,modest,providers,combatPreviews,captureSession}
  const {configureDoc,clearDoc,releaseOutgoing}=stageDocuments(state,context,{environment,ensureFilm,setQuality,reset})
  const {configure,preparePreview,setPreviewActor,setPractice}=stagePreview(state,context,{
    environment,reset,clearDoc,setQuality:viewport.setPreviewQuality
  })
  const {renderFrame,stats,pickShield,prewarm}=stagePlayback(state,context,{releaseOutgoing,render})
  try{
    reset()
    configure(initial)
    view.watchResize()
  }catch(error){dispose();throw error}

  // Only release the context when discarding the canvas. A mounted canvas
  // can host a new stage after the default dispose().
  function dispose({releaseContext=false}={}){
    if(state.disposed)return
    state.disposed=true
    captureSession.dispose()
    state.warming?.abort()
    viewport.dispose()
    // Both overlays are owned by the UI and can move to another stage.
    if(state.debugOverlay?.group)scene.remove(state.debugOverlay.group)
    if(state.cookingOverlay?.group)scene.remove(state.cookingOverlay.group)
    state.debugOverlay=state.cookingOverlay=null
    state.outgoing?.dispose()
    state.sceneDoc?.dispose()
    state.previewActor?.dispose()
    state.fx?.dispose()
    state.outgoing=state.sceneDoc=state.sceneRef=state.blockCamera=null
    state.previewActor=state.previewBinding=state.fx=state.subject=null
    state.clipShot=state.lastPose=state.practice=null
    cache.clear()
    combatPreviews.clear()
    output.dispose()
    scene.clear()
    renderer.dispose()
    if(releaseContext)renderer.forceContextLoss()
  }
  function setOverlay(key,ctrl){
    if(state[key]?.group)scene.remove(state[key].group)
    state[key]=ctrl
    if(ctrl?.group)scene.add(ctrl.group)
    state.changed=true
  }

  return {beginCapture,dispose,setPractice,clearCache(){cache.clear();combatPreviews.clear()},pickShield,configure,configureDoc,
    get cold(){return state.cold&&!state.sceneDoc},
    get preparing(){return !!state.warming&&!state.warming.signal.aborted},
    clearDoc,prewarm,setPreviewActor,getPreviewBinding:()=>state.sceneDoc?null:state.previewBinding,
    resize,preparePreview,navigation,flight:view.flight,
    takeCombat:combatPreviews.take,
    configureCombat(take,s,manual){return configureDoc({palette:s.colors},s,take,state.userOrbit&&!manual)},
    setSceneView(viewMode){
      state.settings={...state.settings,viewMode}
      if(state.docMode!=='composition')reset()
      else{state.manualFrame=false;state.changed=true}
    },
    cameraTool,resumeShot,cameraFrame,setShot,
    setDebugOverlay(ctrl){setOverlay('debugOverlay',ctrl)},
    setCookingOverlay(ctrl){setOverlay('cookingOverlay',ctrl)},
    getSceneInstance:()=>state.sceneDoc,getRendererInfo:()=>({render:renderer.info?.render,memory:renderer.info?.memory,programs:renderer.info?.programs?.length??0}),
    scene,camera,controls,draw,reset,stats,magnify,capture,azimuth:()=>controls.getAzimuthalAngle(),invalidate:()=>state.changed=true}
}
