import {cameraPose} from '../core/cameraKeys.js'
import {createStageCamera,stageFov} from './stageCamera.js'
import {isToon} from './look.js'

// Three caches the shadow defines in each material's program. Reusing the
// fog object across looks no longer makes a hidden receiver pick a fresh
// program automatically when it reappears. Refresh only on a mode change.
function shadowMode(renderer,scene,enabled){
  const shadow=renderer.shadowMap
  if(shadow.enabled!==enabled){
    shadow.enabled=enabled
    const receivers=new Set<import('three').Material>()
    scene.traverse(node=>{
      if(!node.receiveShadow||!node.material)return
      if(Array.isArray(node.material)){
        for(const material of node.material)if(material)receivers.add(material)
      }else receivers.add(node.material)
    })
    for(const material of receivers)material.needsUpdate=true
  }
  shadow.needsUpdate=true
}

// setPixelRatio calls setSize internally. Supply the complete buffer size
// once so a resize never allocates the old viewport at the new density.
export function setStageBuffer(renderer,w,h,ratio){
  if(renderer.setDrawingBufferSize&&!renderer.xr?.isPresenting){
    renderer.setDrawingBufferSize(w,h,ratio)
  }else{
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
  }
}

// Viewport dimensions and interactive camera controls belong to the canvas.
// A capture temporarily supplies its own projection and pixel ratio.
export function stageViewport(state,{canvas,scene,camera,renderer,glow,render,capturing}){
  let tw=0,th=0,px,elapsed=0,frames=0,editFrame=null

  function setQuality(q){
    state.quality=q
    px=q==='eco'?.78:q==='ultra'?Math.min(2,Math.max(1.35,window.devicePixelRatio)):
      Math.min(isToon(state.style)?1.05:1.5,window.devicePixelRatio)
    shadowMode(renderer,scene,q!=='eco'&&!state.cinematic)
    resize()
  }

  function resize(){
    if(state.disposed||capturing())return
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    const reframe=tw&&Math.abs(camera.aspect-w/h)>.001&&!state.userOrbit&&!state.sceneDoc&&state.previewBinding
    tw=w; th=h
    camera.aspect=w/h
    if(!state.userOrbit||!state.sceneDoc)camera.fov=stageFov(state.cinematic,camera.aspect)
    camera.updateProjectionMatrix()
    const budget=state.quality==='ultra'?5000000:isToon(state.style)?1780000:2500000
    setStageBuffer(renderer,w,h,Math.min(px,Math.sqrt(budget/(w*h))))
    if(reframe)reset()
    state.changed=true
  }

  function reset(){
    state.manualFrame=!!state.clipShot
    state.userOrbit=false
    state.lastPose=null
    view.reset(state)
  }
  function takeOrbit(){
    if(state.docMode==='composition'){
      if(!state.manualFrame&&state.lastPose){
        camera.position.fromArray(state.lastPose.eye)
        controls.target.fromArray(state.lastPose.aim)
        camera.lookAt(controls.target)
      }
      state.manualFrame=true
      editFrame?.()
    }
    if(state.userOrbit)return
    if(state.lastPose&&state.sceneDoc){
      camera.position.fromArray(state.lastPose.eye)
      controls.target.fromArray(state.lastPose.aim)
      controls.maxDistance=Math.max(controls.maxDistance,camera.position.distanceTo(controls.target)*1.5)
      camera.fov=state.lastPose.fov||camera.fov
      camera.updateProjectionMatrix()
      camera.lookAt(controls.target)
    }
    state.userOrbit=true
  }


  function setPreviewQuality(quality){
    frames=elapsed=0
    setQuality(quality)
  }

  function adjustResolution(dt,running){
    if(running&&(!state.settings.hz||state.settings.hz>=60)&&state.quality==='auto'&&dt>0&&!canvas.dataset.recording){
      elapsed+=dt;frames++
      if(elapsed>1.65){
        const fps=frames/elapsed, old=px
        if(fps<42)px=Math.max(.62,px-(fps<25?.22:.11))
        else if(fps>56)px=Math.min(px+.08,Math.min(isToon(state.style)?1.05:1.5,devicePixelRatio))
        if(px!==old)resize()
        elapsed=0;frames=0
      }
    }
  }

  const view=createStageCamera(canvas,camera,{
    invalidate:()=>{state.changed=true},takeOrbit,resize,glow,render,
    aimRay:()=>state.sceneDoc?null:state.fx?.group.children[0]?.children[0]?.userData.aimRay,
    needsResize:()=>canvas.clientWidth!==tw||canvas.clientHeight!==th
  })
  const {controls}=view

  return {
    view,reset,resize,setQuality,setPreviewQuality,adjustResolution,
    cameraTool(tool,onEdit){
      editFrame=onEdit
      view.cameraTool(tool,state.docMode)
    },
    resumeShot(){state.manualFrame=false;state.changed=true},
    cameraFrame(p){
      const pose=cameraPose(state.clipShot,p)
      const live=state.manualFrame||!pose
      return {eye:live?camera.position.toArray():pose.eye.slice(),aim:live?controls.target.toArray():pose.aim.slice(),
        fov:pose?.fov??state.clipShot?.fov??37,roll:pose?.roll??state.clipShot?.roll??0}
    },
    setShot(shot,restore=false){
      state.clipShot=shot
      state.manualFrame=false
      if(restore&&shot.eye&&shot.aim){
        controls.target.fromArray(shot.aim)
        camera.position.fromArray(shot.eye)
        controls.update()
        state.userOrbit=true
      }
      state.changed=true
    },
    dispose(){
      editFrame=null
      view.dispose()
    }
  }
}
