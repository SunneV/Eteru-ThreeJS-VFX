import {Group,WebGLRenderTarget} from 'three'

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
    const source=hasHiddenBranch(scene)?visibleMaterials(scene):scene
    const lighting=source===scene?undefined:scene
    if(renderer.compileAsync)await renderer.compileAsync(source,camera,lighting)
    else renderer.compile(source,camera,lighting)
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
