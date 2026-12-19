import {WebGLRenderTarget} from 'three'

const nextFrame=()=>typeof requestAnimationFrame==='function'?new Promise(resolve=>requestAnimationFrame(resolve)):Promise.resolve()

// Compile and upload against the same linear output as the film pass.
// Compiling for the canvas first would build a second set of shader variants.
export async function warmScene(renderer,scene,camera,group,progress){
  const target=new WebGLRenderTarget(48,27)
  const previous=renderer.getRenderTarget()
  const hidden=[],culled=[]
  try{
    progress('shaders')
    await nextFrame()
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
    progress('upload')
    await nextFrame()
    renderer.shadowMap.needsUpdate=true
    renderer.render(scene,camera)
  }finally{
    renderer.setRenderTarget(previous)
    for(const object of hidden)object.visible=false
    for(const object of culled)object.frustumCulled=true
    target.dispose()
  }
}
