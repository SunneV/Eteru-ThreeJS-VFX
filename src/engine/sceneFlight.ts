import {Euler,Vector3} from 'three'
import {listeners} from './listeners.js'

const up=new Vector3(0,1,0)
const editable='input,select,textarea,[contenteditable=true]'
const moves=new Set(['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft','ShiftRight'])
const limit=Math.PI*.499

// The flight pose is only a preview. Preserve the underlying orbit, timeline
// and film camera so a paused inspection cannot edit a shot or its export.
export function sceneFlight(canvas,controls,invalidate){
  const events=listeners(),held=new Set()
  const eye=new Vector3(),forward=new Vector3(),right=new Vector3()
  const velocity=new Vector3(),goal=new Vector3(),angles=new Euler(0,0,0,'YXZ')
  const pose={eye:[],aim:[],roll:0,fov:45}
  let active=false,ready=false,restore=true,grab=null,speed=6
  function axes(){
    forward.set(0,0,-1).applyEuler(angles)
    right.crossVectors(forward,up).normalize()
  }
  function refresh(){
    eye.toArray(pose.eye)
    for(let i=0;i<3;i++)pose.aim[i]=pose.eye[i]+forward.getComponent(i)
    pose.roll=angles.z*180/Math.PI
    invalidate()
  }
  function release(e?){
    if(!grab||e&&e.pointerId!==grab.id)return
    const {id}=grab
    grab=null
    if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id)
    canvas.style.cursor=''
  }
  function clear(){
    held.clear()
    velocity.setScalar(0)
    release()
  }
  function stop(){
    if(!active)return
    active=false
    clear()
    controls.enabled=restore
    invalidate()
  }
  function start(){
    if(!ready||canvas.dataset.recording)return false
    if(active)return true
    restore=controls.enabled
    controls.enabled=false
    active=true
    axes()
    refresh()
    return true
  }
  function key(e){
    if(!active||!moves.has(e.code)||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.(editable))return false
    held.add(e.code)
    if(!e.code.startsWith('Shift'))e.preventDefault()
    return true
  }
  const press=k=>Number(held.has(k))
  function step(dt){
    if(!active||dt<=0)return
    if(canvas.dataset.recording||document.activeElement?.matches(editable)){clear();return}
    if(!held.size&&velocity.lengthSq()<1e-6)return
    const fast=held.has('ShiftLeft')||held.has('ShiftRight')
    goal.copy(forward).multiplyScalar(press('KeyW')-press('KeyS'))
      .addScaledVector(right,press('KeyD')-press('KeyA')).addScaledVector(up,press('KeyE')-press('KeyQ'))
      .normalize().multiplyScalar(speed*(fast?3.5:1))
    // Integrate an exponential response rather than moving once per event.
    const time=Math.min(.09,dt),drag=goal.lengthSq()?16:26,k=-Math.expm1(-drag*time)
    eye.addScaledVector(goal,time-k/drag).addScaledVector(velocity,k/drag)
    velocity.lerp(goal,k)
    refresh()
  }
  function dolly(ratio){
    eye.addScaledVector(forward,-Math.log(ratio)*speed*.54)
    refresh()
  }
  events.on(canvas,'pointerdown',e=>{
    if(!active||grab||canvas.dataset.recording||e.button!==0&&e.button!==2)return
    e.preventDefault()
    e.stopImmediatePropagation()
    grab={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture?.(grab.id)
    canvas.style.cursor='grabbing'
  },true)
  events.on(canvas,'pointermove',e=>{
    if(!active||!grab||e.pointerId!==grab.id)return
    e.stopImmediatePropagation()
    const unit=pose.fov*Math.PI/180/Math.max(1,canvas.clientHeight)*1.5
    angles.y-=(e.clientX-grab.x)*unit
    angles.x=Math.max(-limit,Math.min(limit,angles.x-(e.clientY-grab.y)*unit))
    grab.x=e.clientX
    grab.y=e.clientY
    axes()
    refresh()
  },true)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])events.on(canvas,name,release,true)
  events.on(canvas,'contextmenu',e=>{if(active)e.preventDefault()})
  events.on(canvas,'wheel',e=>{
    if(!active||e.ctrlKey||e.metaKey||canvas.dataset.recording)return
    e.preventDefault()
    e.stopImmediatePropagation()
    dolly(Math.exp(Math.max(-.42,Math.min(.42,e.deltaY*(e.deltaMode?.04:.0018)))))
  },{capture:true,passive:false})
  events.on(document,'keyup',e=>held.delete(e.code))
  events.on(document,'visibilitychange',clear)
  events.on(window,'blur',clear)
  return {
    get active(){return active},
    get pose(){return active?pose:null},
    remember(camera,wide=1){
      if(active)return
      eye.copy(camera.position)
      angles.setFromQuaternion(camera.quaternion,'YXZ')
      pose.fov=camera.fov
      speed=Math.min(40,Math.max(5,2.4*wide))
      ready=true
    },
    key,step,start,stop,clear,dolly,
    reset(){stop();ready=false},
    dispose(){stop();events.dispose()}
  }
}
