import {WebGLRenderTarget} from 'three'

const nextFrame=()=>typeof requestAnimationFrame==='function'?new Promise(resolve=>requestAnimationFrame(resolve)):Promise.resolve()

// Compile and upload against the same linear output as the film pass.
// Compiling for the canvas first would build a second set of shader variants.
export async function warmScene(renderer,scene,camera,group,progress,signal){
  if(signal?.aborted)return
  const target=new WebGLRenderTarget(48,27)
  const previous=renderer.getRenderTarget()
  const hidden=[],culled=[]
  let restored=false
  // The scene may be replaced or disposed while the driver compiles.
  // Restore immediately, before the next stage starts using the renderer.
  function restore(){
    if(restored)return
    restored=true
    renderer.setRenderTarget(previous)
    for(const object of hidden)object.visible=false
    for(const object of culled)object.frustumCulled=true
    target.dispose()
  }
  signal?.addEventListener('abort',restore,{once:true})
  try{
    progress('shaders')
    await nextFrame()
    if(signal?.aborted)return
    group.traverse(object=>{
      if(!object.visible)hidden.push(object)
      if(object.frustumCulled)culled.push(object)
      object.visible=true
      object.frustumCulled=false
    })
    renderer.setRenderTarget(target)
    // The stage lights are already in the scene. Passing the group as a
    // separate source would count them twice in Three's program cache key.
    if(renderer.compileAsync)await renderer.compileAsync(scene,camera)
    else renderer.compile(scene,camera)
    if(signal?.aborted)return
    progress('upload')
    await nextFrame()
    if(signal?.aborted)return
    renderer.shadowMap.needsUpdate=true
    renderer.render(scene,camera)
  }finally{
    signal?.removeEventListener('abort',restore)
    restore()
  }
}
