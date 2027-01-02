import {Color,Vector3} from 'three'
import {stageFov} from './stageCamera.js'
import {setStageBuffer} from './stageViewport.js'

// Keep the capture token private so a stale close/frame call cannot touch a
// later recording, even when both were started on the same canvas.
export function createStageCapture({canvas,renderer,scene,camera,controls,resize,reset=undefined,state,renderFrame}){
  let active=null,disposed=false
  const night=new Color(0),ground=new Vector3()
  // Frame sequences allocate the render targets once, not once per tile.
  // Read frame() before the next animation frame. close() restores the editor.
  // window: a part of what the editor shows, or more than that: {x, y, size},
  // its middle from the middle of the view, to the right and down, and its
  // height, where 1 is the height of the view.
  function beginCapture(width,height,transparent=false,{window=null}={}){
    if(disposed)throw Error('Stage has closed')
    if(active)throw Error('A capture is already in progress')
    const {layers,cinematic,userOrbit,sceneDoc,previewBinding}=state()
    const bg=scene.background,fog=scene.fog
    const visible=layers.map(a=>a.visible)
    const aspect=camera.aspect,fov=camera.fov
    const oldEye=camera.position.clone(),oldTarget=controls.target.clone(),oldMax=controls.maxDistance
    const token=active={}
    function close(){
      if(active!==token)return
      active=null
      layers.forEach((a,i)=>a.visible=visible[i]);scene.background=bg;scene.fog=fog
      if(window)camera.clearViewOffset()
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
      controls.maxDistance=oldMax
      camera.position.copy(oldEye);controls.target.copy(oldTarget);controls.update()
      resize()
    }
    try{
      if(transparent){scene.background=null;scene.fog=null;layers.forEach(a=>a.visible=false)}
      camera.aspect=window?16/9:width/height
      camera.fov=stageFov(cinematic,camera.aspect)
      if(window){
        const {x,y,size}=window,wide=size*width/height
        camera.setViewOffset(camera.aspect,1,camera.aspect/2+x-wide/2,.5+y-size/2,wide,size)
      }
      camera.updateProjectionMatrix()
      if(!userOrbit&&!sceneDoc&&previewBinding)reset()
      setStageBuffer(renderer,width,height,1)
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
      },
      // What the picture shows at the distance of the target: its height in
      // metres, and where the ground under the effect lies, from the top left
      // corner, where 1 is the height of the picture.
      view(){
        camera.updateMatrixWorld()
        const {x,y}=ground.set(0,0,0).project(camera)
        return {height:2*camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360)*(window?.size??1),
          origin:[(x+1)/2*width/height,(1-y)/2]}
      },
      // black: the effect of a transparent capture as it looks over black.
      frame(t,{black=false}={}){
        if(active!==token)throw Error('Capture has closed')
        if(!black)renderFrame(t,transparent)
        else try{
          scene.background=night
          renderFrame(t,'black')
        }finally{scene.background=null}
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
