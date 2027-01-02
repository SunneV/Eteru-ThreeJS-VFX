import * as T from 'three'
import {OrbitControls} from '../../vendor/OrbitControls.js'
import {groundNavigation} from './groundNavigation.js'
import {sceneFlight} from './sceneFlight.js'
import {listeners} from './listeners.js'

export const stageFov=(cinematic,aspect)=>(cinematic?37:36)+Math.max(0,1-aspect)*23

export function createStageCamera(canvas,camera,{invalidate,takeOrbit,aimRay,resize,needsResize,glow,render}){
  const controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI*.482
  controls.minDistance=5.1;controls.maxDistance=30
  controls.enableDamping=true;controls.dampingFactor=.15
  controls.zoomSpeed=.84
  const flight=sceneFlight(canvas,controls,invalidate)
  const navigation=groundNavigation(canvas,camera,controls,takeOrbit,invalidate)
  const events=listeners(),delta=new T.Vector3()
  let observer,orbitPending=false
  function reset({docMode,sceneDoc,sceneRef,previewBinding,nearView,cinematic}){
    flight.reset()
    camera.fov=stageFov(cinematic,camera.aspect)
    camera.updateProjectionMatrix()
    controls.update()
    controls.maxDistance=cinematic?19:30
    const k=previewBinding?.scale||1
    const aspect=Math.max(.35,camera.aspect||1)
    if(docMode==='combat'){
      const framing=sceneDoc.getCamera(0,aspect)
      controls.target.fromArray(framing.aim)
      camera.position.fromArray(framing.eye)
      controls.maxDistance=Math.max(42,camera.position.length()*1.5)
    }else if(docMode==='scene'){
      // Full combat lane, including the paths outside the edited shot.
      const exterior=sceneRef?.stage?.preset==='meadow-aqueduct'
      // Effects without a stage stand close together in the clearing.
      const [width,near,aim,height]=exterior?[34,35,7.5,12]:sceneRef?.stage?[27,34,8.45,10.8]:[13,15,2.9,4.6]
      const depth=Math.max(near,width/(2*aspect*Math.tan(camera.fov*Math.PI/360)))
      controls.maxDistance=Math.max(65,depth*1.6)
      controls.target.set(0,aim,0)
      camera.position.set(0,height,depth)
    }else if(docMode==='composition'){
      const wide=sceneRef.layers?.some(l=>l.part&&l.effect?.taxonomy?.scale==='epic')
      const y=wide?2.12:1.42,d=wide?Math.max(11.9,12.8/aspect):Math.max(9.8,8.5/aspect)
      camera.position.set(1.25,y+.265*d,d)
      controls.target.set(0,y,0)
      controls.maxDistance=Math.max(30,d*1.6)
    }else if(!sceneDoc&&previewBinding?.distance){
      const d=previewBinding.distance,mid=(5.6-d)*.5
      const distance=Math.max(15.8,(d+9)*1.76/aspect)
      controls.maxDistance=Math.max(controls.maxDistance,distance*k*1.6)
      camera.position.set(mid*k,(2.25+distance*.245)*k,distance*k)
      controls.target.set(mid*k,2.25*k,0)
    }else if(!sceneDoc&&previewBinding?.bindMode==='blade_sweep'){
      const mid=previewBinding.combo==='rush'||previewBinding.combo==='launch'?-1:0
      const distance=Math.max(8.9,14/aspect)
      controls.maxDistance=Math.max(controls.maxDistance,distance*k*1.6)
      camera.position.set((mid+1.3)*k,(1.25+.32*distance)*k,distance*k)
      controls.target.set(mid*k,1.25*k,0)
      controls.minDistance=2.4*k
    }else if(!sceneDoc&&previewBinding?.bindMode==='physical_guard'){
      camera.position.set(1.7*k,2.4*k,6.8*k)
      controls.target.set(0,1.19*k,.42*k)
      controls.minDistance=2*k
    }else if(!sceneDoc&&previewBinding?.bindMode==='center_shield'){
      camera.position.set(5.6*k,4.52*k,12*k)
      controls.target.set(0,1.9*k,0)
    }else if(nearView){camera.position.set(0,7.3,5.4);controls.target.set(0,.5,0)}
    else if(cinematic){camera.position.set(0,4.52,13.16);controls.target.set(0,2.68,0)}
    else{camera.position.set(0,6.9,13);controls.target.set(0,2.38,0)}
    if(sceneDoc||!['blade_sweep','physical_guard'].includes(previewBinding?.bindMode))controls.minDistance=5.1
    controls.update();invalidate()
  }
  function cameraTool(tool,docMode){
    controls.mouseButtons.LEFT=tool==='pan'?T.MOUSE.PAN:tool==='zoom'?T.MOUSE.DOLLY:T.MOUSE.ROTATE
    controls.enablePan=!!tool
    controls.enableDamping=!tool
    controls.minPolarAngle=tool ? .001 : .15
    controls.maxPolarAngle=tool?Math.PI-.001:Math.PI*.482
    controls.minDistance=tool ? .1 : 5.1
    if(tool)controls.maxDistance=150
    else if(docMode==='composition')controls.maxDistance=Math.max(30,controls.getDistance())
  }
  const savedEye=new T.Vector3(),savedRotation=new T.Quaternion()
  const practiceOffset=new T.Vector3(),practiceAt=new T.Vector3(),practiceLight=new T.Vector3()
  function drawPractice(practice,previewActor,previewBinding,fx,t,alpha){
    const {x,z,charge,active,moving}=practice,k=previewBinding.scale
    const root=previewActor.group,actor=previewActor.actor.group
    const offset=practiceOffset.set(x*k,0,z*k)
    const normal=fx.group.visible
    savedEye.copy(camera.position)
    savedRotation.copy(camera.quaternion)
    previewActor.liveWake(offset,practice.dt)
    root.position.copy(offset)
    fx.group.position.add(offset)
    glow.position.add(offset)
    fx.group.visible=active&&normal
    const at=practiceAt.copy(actor.position).add(offset)
    const forward=previewBinding.rotation[1]===0?0:1
    if(active)glow.intensity*=practice.power
    if(!active){
      actor.position.y+=k*.051*Math.sin(moving)*practice.speed
      actor.rotation.x+=.18*practice.speed
      glow.position.copy(at).add(practiceLight.set(.65,1.2,0).multiplyScalar(k))
      glow.intensity=charge*5
    }
    camera.position.set(at.x-(forward?7.1:1.28)*k,at.y+3.46*k,at.z+(forward?1.28:-7.1)*k)
    camera.lookAt(at.x+(forward?3.1:-.32)*k,at.y+1.16*k,at.z+(forward?.32:3.1)*k)
    try{
      render(t,alpha)
    }finally{
      camera.position.copy(savedEye);camera.quaternion.copy(savedRotation)
      root.position.set(0,0,0)
      fx.group.position.sub(offset);fx.group.visible=normal
      glow.position.sub(offset)
    }
  }
  function magnify(ratio){
    if(flight.active)return flight.dolly(ratio)
    takeOrbit()
    delta.copy(camera.position).sub(controls.target)
    delta.setLength(T.MathUtils.clamp(delta.length()*ratio,controls.minDistance,controls.maxDistance))
    camera.position.copy(controls.target).add(delta);controls.update();invalidate()
  }
  events.on(controls,'change',invalidate)
  // OrbitControls emits start on a plain click. Take control only on motion,
  // starting from the displayed shot instead of the director's resting pose.
  events.on(controls,'start',()=>{orbitPending=true})
  events.on(controls,'end',()=>{orbitPending=false})
  const cursor=new T.Vector2()
  function steer(e){
    if(canvas.dataset.recording)return
    const aim=aimRay()
    if(!aim)return
    if(!e||e.buttons)aim(camera,null)
    else{
      const rect=canvas.getBoundingClientRect()
      cursor.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
      aim(camera,cursor)
    }
    invalidate()
  }
  events.on(canvas,'pointerleave',()=>steer(null))
  events.on(canvas,'pointermove',e=>{
    steer(e)
    if(controls.enabled&&orbitPending&&e.buttons&&(e.movementX||e.movementY))takeOrbit()
  },true)
  events.on(canvas,'wheel',()=>{if(controls.enabled&&controls.enableZoom)takeOrbit()},true)
  function watchResize(){
    events.on(window,'resize',resize)
    if(typeof ResizeObserver!=='undefined'){
      observer=new ResizeObserver(()=>{if(needsResize())resize()})
      observer.observe(canvas)
    }
  }
  function dispose(){
    observer?.disconnect()
    events.dispose()
    flight.dispose()
    navigation.dispose()
    controls.dispose()
  }
  return {controls,navigation,flight,reset,cameraTool,magnify,drawPractice,watchResize,dispose}
}
