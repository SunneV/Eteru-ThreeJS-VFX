import {Plane,Raycaster,Vector2,Vector3} from 'three'
import {listeners} from './listeners.js'

const up=new Vector3(0,1,0)
const ground=new Plane(up,0)
const bindings={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0]}

export function groundNavigation(canvas,camera,controls,takeOrbit,invalidate){
  const ray=new Raycaster(),pointer=new Vector2(),held=new Set<string>()
  const forward=new Vector3(),right=new Vector3(),delta=new Vector3()
  const events=listeners(),hit=new Vector3(),previousHit=new Vector3()
  let grab=null
  function groundHit(x,y,out){
    const rect=canvas.getBoundingClientRect()
    pointer.set((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height)
    camera.updateMatrixWorld()
    ray.setFromCamera(pointer,camera)
    // Near the horizon the ray becomes parallel. Use the center plane there.
    if(ray.ray.direction.y>-.08)return null
    return ray.ray.intersectPlane(ground,out)
  }
  function shift(vector){
    camera.position.add(vector)
    controls.target.add(vector)
    controls.update()
    invalidate()
  }
  function directions(){
    camera.getWorldDirection(forward)
    forward.y=0
    forward.normalize()
    right.crossVectors(forward,up)
  }
  function end(e){
    if(!grab||e.pointerId!=null&&e.pointerId!==grab.id)return
    canvas.style.cursor=''
    if(canvas.hasPointerCapture(grab.id))canvas.releasePointerCapture(grab.id)
    grab=null
  }
  function clear(){
    held.clear()
    end({})
  }
  events.on(canvas,'pointerdown',e=>{
    if(e.button!==1||!controls.enabled||grab)return
    e.preventDefault()
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    grab={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.style.cursor='grabbing'
  },true)
  events.on(canvas,'pointermove',e=>{
    if(!grab||e.pointerId!==grab.id)return
    e.stopImmediatePropagation()
    if(!grab.active){
      if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<2)return
      takeOrbit()
      grab.active=true
      grab.at=groundHit(grab.x,grab.y,previousHit)
    }
    const current=groundHit(e.clientX,e.clientY,hit)
    const span=controls.getDistance()
    if(current&&grab.at){
      delta.subVectors(grab.at,current)
    }else{
      directions()
      const unit=2*span*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight
      delta.copy(right).multiplyScalar((grab.x-e.clientX)*unit).addScaledVector(forward,(e.clientY-grab.y)*unit)
    }
    grab.x=e.clientX
    grab.y=e.clientY
    shift(delta.clampLength(0,span*.7))
    grab.at=groundHit(e.clientX,e.clientY,previousHit)
  },true)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])events.on(canvas,name,end,true)
  events.on(canvas,'auxclick',e=>{if(e.button===1)e.preventDefault()})
  events.on(window,'blur',clear)
  events.on(document,'visibilitychange',clear)
  events.on(document,'keyup',e=>held.delete(e.code))
  return {
    clear,
    dispose(){events.dispose();clear()},
    key(e){
      if(!Object.hasOwn(bindings,e.code)||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||
        e.target?.closest?.('input,select,textarea,[contenteditable=true]')||!controls.enabled)return false
      e.preventDefault()
      held.add(e.code)
      return true
    },
    step(dt){
      if(!held.size||grab||dt<=0||!controls.enabled)return
      if(document.activeElement?.matches('input,select,textarea,[contenteditable=true]')){held.clear();return}
      takeOrbit()
      directions()
      delta.set(0,0,0)
      for(const key of held){
        const [x,z]=bindings[key]
        delta.addScaledVector(right,x).addScaledVector(forward,z)
      }
      shift(delta.normalize().multiplyScalar(controls.getDistance()*.55*Math.min(.08,dt)))
    }
  }
}
