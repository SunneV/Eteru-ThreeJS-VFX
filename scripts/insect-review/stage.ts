import {Group,PerspectiveCamera,Scene,WebGLRenderer} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {disposeTree} from '../../src/core/dispose.js'

const positions={side:[.05,.08],top:[0,1.54],under:[.22,-.33],orbit:[-.38,.28]}

// Same renderer, palette, load and flight clock as the library. Only the
// backdrop and the inspection camera belong to the review page.
export function study(canvas,manual,{render,camera:rail}){
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true})
  const camera=new PerspectiveCamera(38,1,.04,128)
  const controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.rotateSpeed=.55
  controls.minDistance=1.6
  controls.maxDistance=28
  controls.autoRotateSpeed=1.02
  let studies=[],settings,focus,detail,shot='film',dirty=true,stacked=false
  controls.addEventListener('change',()=>{dirty=true})
  controls.addEventListener('start',()=>{
    shot='manual'
    controls.autoRotate=false
    manual()
  })
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight
    const scale=Math.min(devicePixelRatio,1.85,Math.sqrt(2350000/Math.max(1,width*height)))
    renderer.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),false)
    const split=studies.length===2
    stacked=split&&width<height*1.12
    canvas.parentElement.classList.toggle('stacked',stacked)
    camera.aspect=width/Math.max(1,height)*(stacked?2:split?.5:1)
    camera.updateProjectionMatrix()
    if(positions[shot])view(shot)
    dirty=true
  }
  function view(name){
    shot=name
    controls.autoRotate=shot==='orbit'
    if(positions[name]){
      const [az,elev]=positions[name]
      const plant=settings?.kind==='meadow'
      const d=(plant?7.88:9.66)*Math.max(1,1.17/camera.aspect)
      controls.target.set(0,plant?1.57:2.748,0)
      camera.position.set(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev))
        .multiplyScalar(d).add(controls.target)
      camera.fov=42
      camera.updateProjectionMatrix()
      controls.update(0)
    }
    dirty=true
  }
  function load(preset,seed,power,compare,focusAt,inspect){
    focus=focusAt
    for(const {root,tick} of studies){
      tick.dispose?.()
      disposeTree(root)
    }
    settings={...preset,viewMode:'cinema',lod:0,density:1,seed}
    const levels=compare?[.4,1.6]:[power]
    detail=inspect?.(levels,cinema)
    const resized=levels.length!==studies.length
    studies=levels.map(hitPower=>{
      const root=new Group(),scene=new Scene()
      const tick=render(root,{...settings,hitPower})
      scene.add(root)
      return {scene,root,tick}
    })
    if(resized)resize()
    dirty=true
    return detail?.at
  }
  // One camera for both loads. Scissors isolate depth and colour clears
  // without introducing a second WebGL context or animation loop.
  function present(t){
    const paired=studies.length===2
    const width=canvas.width,height=canvas.height
    renderer.setScissorTest(paired)
    for(let i=0;i<studies.length;i++){
      const {tick,scene}=studies[i]
      const x=paired&&!stacked?Math.floor(i*width/2):0
      const y=stacked?Math.floor((1-i)*height/2):0
      const w=paired&&!stacked?Math.floor((i+1)*width/2)-x:width
      const h=stacked?Math.floor((2-i)*height/2)-y:height
      renderer.setViewport(x,y,w,h)
      if(paired)renderer.setScissor(x,y,w,h)
      tick(t)
      renderer.render(scene,camera)
    }
  }
  function cinema(t){
    return rail.frame(settings,t/settings.duration)
  }
  function frame(t,elapsed,playing){
    if(shot==='orbit')controls.update(elapsed)
    if(!playing&&!dirty)return
    const inspecting=shot==='wings'||shot==='focus'
    if(shot==='film'||shot==='macro'||inspecting){
      const framing=inspecting?detail.frame(t):cinema(t)
      if(shot==='macro')focus(t,framing)
      const {eye,aim,lens,fitLens}=framing
      controls.target.fromArray(aim)
      const fit=Math.max(studies.length===2?1.054:1,fitLens/camera.aspect)
      camera.position.fromArray(eye).sub(controls.target).multiplyScalar(fit).add(controls.target)
      camera.fov=lens
      camera.lookAt(controls.target)
      camera.updateProjectionMatrix()
    }
    present(t)
    dirty=false
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  return {load,view,frame,refresh:()=>{dirty=true}}
}
