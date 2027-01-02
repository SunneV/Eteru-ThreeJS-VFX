import * as T from 'three'
import {createHull} from './hull.js'
import {angles,camera,fitLens} from './camera.js'

// Share the renderer between the reference image and moving model.
export function studio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  const lens=camera()
  let current,previous,disposed=false
  // Only the active view and the last comparison can be needed together.
  // Pinned views can swap places without reallocating either model.
  function get(key){
    if(current?.key===key)return current
    const next=previous?.key===key?previous:{key,...createHull(key)}
    if(next!==previous)previous?.dispose()
    previous=current
    current=next
    return current
  }
  function draw(key,width,height,{view='orbit',angle=angles[view],time=0,zoom=1}={}){
    if(disposed||width<1||height<1)return
    const actor=get(key)
    if(width!==canvas.width||height!==canvas.height)renderer.setSize(width,height,false)
    const flight=view==='flight'
    actor.pose(time,flight)
    fitLens(lens,actor.points,width/height,angle[0],angle[1],zoom,flight)
    renderer.render(actor.scene,lens)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    current?.dispose()
    previous?.dispose()
    current=previous=null
    renderer.dispose()
  }
  return {draw,dispose}
}
