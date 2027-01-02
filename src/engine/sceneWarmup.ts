import {Group,Vector4,WebGLRenderTarget} from 'three'

const nextFrame=()=>typeof requestAnimationFrame==='function'?new Promise(resolve=>requestAnimationFrame(resolve)):Promise.resolve()

function hasHiddenBranch(node){
  return !node.visible||node.children.some(hasHiddenBranch)
}

// Three compiles materials even under hidden parents and gathers lights
// from both arguments. Keep the original scene as the only lighting source.
// This read-only view visits the visible materials without reparenting them.
export function visibleMaterials(scene){
  const source=new Group()
  source.traverse=visit=>{
    scene.traverseVisible(node=>{
      if(!node.isLight&&node.material?.visible!==false)visit(node)
    })
  }
  return source
}

// A newer pick need not wait for an obsolete fetch or shader link.
export async function untilReady(work,signal){
  if(!signal)return work
  let stop
  const cancelled=new Promise(resolve=>{stop=resolve})
  if(signal.aborted)stop()
  else signal.addEventListener('abort',stop,{once:true})
  try{return await Promise.race([work,cancelled])}
  finally{signal.removeEventListener('abort',stop)}
}

// The driver may still be uploading buffers or specializing the pipeline
// after render() returns. Wait for this frame, without blocking the browser.
export async function awaitFrame(renderer,signal){
  const gl=renderer.getContext?.()
  if(signal.aborted||!gl?.fenceSync||gl.isContextLost())return
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!fence)return
  try{
    gl.flush()
    for(let i=0;i<600;i++){
      await nextFrame()
      if(signal.aborted||gl.isContextLost())return
      const result=gl.clientWaitSync(fence,0,0)
      if(result===gl.ALREADY_SIGNALED||result===gl.CONDITION_SATISFIED)return
      if(result===gl.WAIT_FAILED)throw Error('GPU frame preparation failed')
    }
    throw Error('Timed out waiting for the first frame')
  }finally{gl.deleteSync(fence)}
}

// Linear film passes and direct canvas draws have different shader keys.
// Draw into a tiny matching target or a single pixel under the loader.
export async function warmScene(renderer,scene,camera,group,progress,signal?,{film=true,actor}:{
  film?:boolean|{target?:WebGLRenderTarget,upload?:(scene:unknown,camera:unknown)=>unknown}
  actor?:Pick<import('three').Object3D,'traverse'>
}={}){
  if(signal?.aborted)return
  const pipeline=typeof film==='object'?film:undefined
  const temporary=film&&!pipeline?.target?new WebGLRenderTarget(48,27):null
  const target=pipeline?.target??temporary
  const previous=renderer.getRenderTarget()
  const hidden=[],culled=[],textures=new Set()
  let restored=false
  function expose(object){
    // A take can swap pose maps as it plays. Only the opening pair is
    // bound to its materials now. Ownership stays with the emitter.
    if(object.userData.warmTextures){
      for(const texture of object.userData.warmTextures())textures.add(texture)
    }
    if(!object.visible)hidden.push(object)
    if(object.frustumCulled)culled.push(object)
    object.visible=true
    object.frustumCulled=false
  }
  // Release the renderer immediately when another selection takes over,
  // even if the driver is still linking the abandoned effect.
  function restore(){
    if(restored)return
    restored=true
    renderer.setRenderTarget(previous)
    for(const object of hidden)object.visible=false
    for(const object of culled)object.frustumCulled=true
    temporary?.dispose()
  }
  signal?.addEventListener('abort',restore,{once:true})
  try{
    progress('shaders')
    await nextFrame()
    if(signal?.aborted)return
    group.traverse(expose)
    actor?.traverse(expose)
    renderer.setRenderTarget(target)
    const source=hasHiddenBranch(scene)?visibleMaterials(scene):scene
    const lighting=source===scene?undefined:scene
    if(renderer.compileAsync)await untilReady(renderer.compileAsync(source,camera,lighting),signal)
    else renderer.compile(source,camera,lighting)
    if(signal?.aborted)return
    progress('upload')
    await nextFrame()
    if(signal?.aborted)return
    for(const texture of textures)renderer.initTexture(texture)
    renderer.shadowMap.needsUpdate=true
    if(pipeline?.upload)return pipeline.upload(scene,camera)
    const viewport=target?null:renderer.getViewport(new Vector4())
    try{
      if(viewport)renderer.setViewport(0,0,1,1)
      renderer.render(scene,camera)
    }finally{if(viewport)renderer.setViewport(viewport)}
  }finally{
    signal?.removeEventListener('abort',restore)
    restore()
  }
}
