import * as T from 'three'
import {lookOf} from '../core/registry.js'
import {onGround} from '../core/lamps.js'
import {cameraPose} from '../core/cameraKeys.js'
import {sourceSeconds} from './retime.js'
import {windAt} from './engine.js'
import {heldTime,impactMotion} from './impactMotion.js'
import {sampleTime} from './clock.js'
import {awaitFrame,untilReady,visibleMaterials,warmScene} from './sceneWarmup.js'
import {hitSurface} from './picking.js'

// Live playback, capture and shader warm-up must all advance the same clock.
function updateStage(state,{backdrop,renderer,controls},t){
  const {studio,glow}=backdrop
  const clock=Math.max(1e-5,(state.settings.energy??1)*(state.settings.rate??1))
  const w=windAt(state.settings,sampleTime(state.settings,t*clock)/clock)
  if(!Number.isFinite(w[0]))w[0]=0
  if(!Number.isFinite(w[1]))w[1]=0
  if(state.sceneDoc){
    const effectTime=state.clipShot&&state.settings.viewMode==='cinema'?heldTime(state.clipShot,t,state.sceneDoc.duration):t
    state.sceneDoc.update(effectTime,w)
    const emitted=state.sceneDoc.getLights?.({live:true})??[]
    // Authored stages supply their own lighting. The preview light still
    // points at the last standalone effect, which may be anywhere on set.
    const staged=state.docMode==='scene'&&state.sceneRef.stage?.preset&&state.sceneRef.stage.preset!=='none'
    // Land without a stage sees one lamp. The effect that throws the most light
    // on the ground takes it, and between two flashes it stays dark. A shell
    // high in the sky leaves it to the fire that burns down here.
    const lit=state.docMode==='scene'&&!staged&&state.sceneDoc.lit
    const key=lit?emitted.reduce((best,l)=>onGround(l)>onGround(best)?l:best,null):null
    backdrop.updateLights(key?emitted.filter(l=>l!==key):emitted)
    glow.intensity=key?key.intensity:emitted.length||staged||lit?0:(state.settings.lightingPower??1)*(lookOf(state.settings).glow??2.4)
    if(key){
      glow.color.set(key.color??0xffaa44)
      glow.position.fromArray(key.position)
      glow.distance=key.distance??12
    }
    if(studio.visible)studio.userData.update(state.settings.mood,t,state.sceneDoc.group.userData.craterCuts)
    if(state.world.group.visible)state.world.update(t,...w)
    state.debugOverlay?.update?.(state.sceneDoc,t)
    state.cookingOverlay?.update?.(performance.now()*0.001)
    return
  }
  if(state.settings.lod==='auto')state.fx.setDistance(controls.getDistance())
  const d=state.settings.duration||4
  const elapsed=t*clock
  const phase=sampleTime(state.settings,state.settings.repeat?elapsed%d:Math.min(d,elapsed))/d
  const release=state.previewActor?.releaseAt||0
  const activeTime=release?Math.max(0,(phase-release)/(1-release))*d/clock:t
  const main=state.fx.group.children[0]?.children[0]
  if(main?.userData.beforeSweep!==undefined){
    main.visible=main.userData.beforeSweep
    delete main.userData.beforeSweep
  }
  state.fx.update(activeTime,w,state.settings)
  state.fx.group.position.set(0,0,0)
  state.fx.group.visible=!release||phase>=release
  const primary=state.fx.group.children[0]?.children[0]
  if(primary&&state.settings.main!==false){
    if(!state.previewActor?.origins)primary.userData.setVolleyTargets?.(null)
    if(!state.previewActor?.origins)primary.userData.setVolleyOrigins?.(null)
    if(!state.previewActor?.releaseAt)primary.userData.setArrowRelease?.(false)
  }
  state.debugOverlay?.update?.(state.fx,t)
  state.cookingOverlay?.update?.(performance.now()*0.001)
  state.subject=backdrop.updatePreviewLight(state.settings,t,state.fx.group,state.style)
  if(state.previewActor){
    state.previewActor.update(phase,state.fx,glow)
    renderer.shadowMap.needsUpdate=true
  }
  if(studio.visible)studio.userData.update(state.settings.mood,t)
  if(state.world.group.visible)state.world.update(t,...w)
}

// An effect may ask the picture to answer it: `userData.picture` of its group
// holds what a film pass can do, such as `hush`, `shaft` and `contact`.
function pictured({settings,fx},motion){
  const own=settings.viewMode==='normal'||settings.main===false?null:fx.group.getObjectByName(settings.kind)?.userData.picture
  return own?{...motion,...own}:motion
}

export function stagePlayback(state,context,{releaseOutgoing,render}){
  const {scene,renderer,camera,controls,view,direct,cache,providers,captureSession,backdrop}=context
  const {glow}=backdrop
  const step=t=>updateStage(state,context,t)
  const savedEye=new T.Vector3(),savedTarget=new T.Vector3(),savedRotation=new T.Quaternion()
  function drawScene(t,alpha=false){
    if(state.sceneDoc){
      const tracked=state.blockCamera&&(!state.userOrbit||captureSession.active)&&!state.clipShot?.keys?.length&&!state.clipShot?.eye?
        state.blockCamera.userData.blockCamera?.(camera.aspect):null
      const shot=!tracked&&state.docMode==='composition'&&state.clipShot&&state.settings.viewMode==='cinema'?state.clipShot:null
      const frame=shot?cameraPose(shot,t/state.sceneDoc.duration):null
      const flight=state.docMode==='scene'&&!captureSession.active?view.flight:null
      let camPose=flight?.pose??tracked
      if(!camPose&&shot)camPose=!state.manualFrame||captureSession.active?frame:null
      if(!camPose&&!shot&&!state.userOrbit){
        camPose=state.settings.viewMode==='normal'?state.sceneDoc.getSideCamera?.(t,camera.aspect):
          state.sceneDoc.getCamera?.(t,camera.aspect)
      }
      if(!captureSession.active&&!flight?.active)state.lastPose=camPose
      const oldFov=camera.fov
      if(camPose||shot){
        savedEye.copy(camera.position)
        savedTarget.copy(controls.target)
        savedRotation.copy(camera.quaternion)
      }
      if(camPose){
        camera.position.fromArray(camPose.eye)
        controls.target.fromArray(camPose.aim)
        camera.lookAt(controls.target)
        if(camPose.roll)camera.rotateZ(camPose.roll*Math.PI/180)
        const {kick}=camPose,fov=camPose.fov?camPose.fov+(kick?.fov??0):0
        if(kick){
          camera.translateX(kick.x);camera.translateY(kick.y);camera.translateZ(kick.z)
          camera.rotateX(kick.pitch);camera.rotateY(kick.yaw);camera.rotateZ(kick.roll*Math.PI/180)
        }
        if(fov&&fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix()}
      }
      flight?.remember(camera,state.sceneRef?.stage?.params?.wide)
      const post=flight?.active||state.settings.viewMode==='normal'&&state.docMode!=='composition'?{}:state.sceneDoc.getPostFx?.()??{}
      if(shot){
        if(!camPose&&frame?.roll)camera.rotateZ(frame.roll*Math.PI/180)
        const motion=impactMotion(shot,t/state.sceneDoc.duration)
        camera.fov=Math.max(12,(frame?.fov??shot.fov)+motion.fovDeg)
        camera.updateProjectionMatrix()
        camera.translateX(motion.sway)
        camera.translateY(motion.heave)
        camera.translateZ(motion.dolly)
        camera.rotateZ(motion.roll)
        camera.rotateX(motion.pitch)
        camera.updateMatrixWorld()
        post.blur=motion.blur
        post.contact=controls.target.toArray()
      }
      post.smooth=state.docMode==='combat'
      post.pixelCenters=captureSession.active
      try{
        render(t,alpha,post,post.impact??0,post.rush??0,state.sceneDoc.atmosphere)
      }finally{
        releaseOutgoing()
        if(camPose||shot){
          camera.position.copy(savedEye);controls.target.copy(savedTarget);camera.quaternion.copy(savedRotation)
          if(oldFov!==camera.fov){camera.fov=oldFov;camera.updateProjectionMatrix()}
        }
      }
      return
    }
    if(state.practice&&state.previewActor&&!captureSession.active){
      view.drawPractice(state.practice,state.previewActor,state.previewBinding,state.fx,t,alpha)
      return
    }
    if(state.previewBinding?.bindMode==='blade_sweep'||state.previewBinding?.distance){
      render(t,alpha)
      return
    }
    direct(state.settings,t,controls.target,motion=>{
      const power=glow.intensity
      glow.intensity*=1+motion.hit*.88
      try{
        render(t,alpha,pictured(state,motion),motion.hit,motion.rush)
      }finally{glow.intensity=power}
    },state.subject)
  }

  function renderFrame(t,transparent=false){
    const at=sourceSeconds(state.settings,t)
    step(at)
    // At time zero an emitter can still hide its entire first pose. Queue
    // visible programs together, before the first draw waits on any of them.
    if(state.prepareSelection&&!state.sceneDoc&&(at>0||!state.drawn)){
      // The very first picture may be of second zero: link what it shows, and
      // the rest with the frame after it.
      if(at>0)state.prepareSelection=false
      if(!state.previewActor)state.film?.prepare?.(visibleMaterials(state.fx.group),camera,scene)
    }
    state.drawn=true
    drawScene(at,transparent)
  }

  function stats(){
    const targetGroup=state.sceneDoc?.group??state.fx.group
    let instances=0,meshes=0
    targetGroup.traverse(o=>{
      if(!o.geometry)return
      if(o.geometry.isInstancedBufferGeometry&&Number.isFinite(o.geometry.instanceCount))instances+=o.geometry.instanceCount
      else if(o.isInstancedMesh)instances+=o.count
      else instances++
      meshes++
    })
    return {lod:state.fx?.lod??0,instances,meshes,distance:controls.getDistance(),cache:cache.stats(),info:renderer.info?.render}
  }
  function pickShield(x,y,t){
    return direct(state.settings,sourceSeconds(state.settings,t),controls.target,()=>hitSurface(state.fx.group,camera,state.settings,x,y))
  }
  async function prewarm(progress:(phase:string)=>void=()=>{},startSec=0){
    const doc=state.sceneDoc,cast=doc??state.fx
    if(state.disposed||!cast||!renderer.compile)return
    state.warming?.abort()
    const owner=state.warming=new AbortController()
    const {signal}=owner
    try{
      const pending=providers.whenAssetsReady?.()
      if(pending)await untilReady(pending,signal)
      if(signal.aborted)return
      // Drive every lamp slot and the active LOD before compiling the cast.
      step(0)
      const film=state.film?.preparePasses?.(state.settings)??!!state.film
      await warmScene(renderer,scene,camera,cast.group,progress,signal,{
        film,actor:doc?null:state.previewActor?.group
      })
      if(signal.aborted)return
      progress('frame')
      if(signal.aborted)return
      const at=sourceSeconds(state.settings,startSec)
      step(at)
      renderer.shadowMap.needsUpdate=true
      drawScene(at)
      await awaitFrame(renderer,signal)
      if(signal.aborted)return
      if(!doc){
        state.drawn=true
        state.prepareSelection=false
        state.prepared?.add(cast.group.children[0]??cast)
        if(state.previewActor)state.prepared?.add(state.previewActor.group)
      }
      state.changed=true
    }finally{
      if(state.warming===owner)state.warming=null
      if(!signal.aborted&&!doc)state.cold=false
    }
  }
  return {renderFrame,stats,pickShield,prewarm}
}
