import {stageFov} from './stageCamera.js'

// Keep the capture token private so a stale close/frame call cannot touch a
// later recording, even when both were started on the same canvas.
export function createStageCapture({canvas,renderer,scene,camera,controls,resize,reset,state,renderFrame}){
  let active=null,disposed=false
  // Frame sequences allocate the render targets once, not once per tile.
  // Read frame() before the next animation frame. close() restores the editor.
  function beginCapture(width,height,transparent=false){
    if(disposed)throw Error('Stage has closed')
    if(active)throw Error('A capture is already in progress')
    const {layers,cinematic,userOrbit,sceneDoc,previewBinding}=state()
    const bg=scene.background,fog=scene.fog
    const visible=layers.map(a=>a.visible)
    const oldRatio=renderer.getPixelRatio(),aspect=camera.aspect,fov=camera.fov
    const oldEye=camera.position.clone(),oldTarget=controls.target.clone(),oldMax=controls.maxDistance
    const token=active={}
    function close(){
      if(active!==token)return
      active=null
      layers.forEach((a,i)=>a.visible=visible[i]);scene.background=bg;scene.fog=fog
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
      controls.maxDistance=oldMax
      camera.position.copy(oldEye);controls.target.copy(oldTarget);controls.update()
      renderer.setPixelRatio(oldRatio);resize()
    }
    try{
      if(transparent){scene.background=null;scene.fog=null;layers.forEach(a=>a.visible=false)}
      camera.aspect=width/height
      camera.fov=stageFov(cinematic,camera.aspect)
      camera.updateProjectionMatrix()
      if(!userOrbit&&!sceneDoc&&previewBinding)reset()
      renderer.setPixelRatio(1);renderer.setSize(width,height,false)
      return {profileContext(){
        if(active!==token)throw Error('Capture has closed')
        // The profiler measures full-stage timing but counts fragments only
        // from effect nodes, excluding the environment, actor rigs and grade.
        const {docMode,sceneDoc,fx}=state()
        const group=sceneDoc?.group??fx.group
        let roots=[group]
        if(docMode==='scene'){
          const names=new Set(sceneDoc.schedule.actors.filter(a=>a.doc&&!a.rig).map(a=>a.as))
          roots=group.children.filter(node=>names.has(node.name)||node.name.startsWith('link_')||
            /_\d+$/.test(node.name)&&names.has(node.name.replace(/_\d+$/,'')))
        }
        return {renderer,roots}
      },frame(t){
        if(active!==token)throw Error('Capture has closed')
        renderFrame(t,transparent)
        return canvas
      },close}
    }catch(error){close();throw error}
  }
  function capture(t,width,height,transparent=false){
    const batch=beginCapture(width,height,transparent)
    try{
      const image=document.createElement('canvas')
      image.width=width;image.height=height
      image.getContext('2d').drawImage(batch.frame(t),0,0)
      return image
    }finally{batch.close()}
  }
  return {beginCapture,capture,get active(){return !!active},dispose(){disposed=true;active=null}}
}
