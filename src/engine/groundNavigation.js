import {Plane,Raycaster,Vector2,Vector3} from 'three'

const up=new Vector3(0,1,0)
const ground=new Plane(up,0)
const bindings={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0]}

export function groundNavigation(canvas,camera,controls,takeOrbit,invalidate){
  const ray=new Raycaster(),pointer=new Vector2(),held=new Set()
  const forward=new Vector3(),right=new Vector3(),delta=new Vector3()
  let grab=null
  function groundHit(e){
    const rect=canvas.getBoundingClientRect()
    pointer.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height)
    camera.updateMatrixWorld()
    ray.setFromCamera(pointer,camera)
    // Near the horizon the ray becomes parallel. Use the center plane there.
    if(ray.ray.direction.y>-.08)return null
    return ray.ray.intersectPlane(ground,new Vector3())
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
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==1||!controls.enabled||grab)return
    e.preventDefault()
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    grab={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.style.cursor='grabbing'
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(!grab||e.pointerId!==grab.id)return
    e.stopImmediatePropagation()
    if(!grab.active){
      if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<2)return
      takeOrbit()
      grab.active=true
      grab.at=groundHit({clientX:grab.x,clientY:grab.y})
    }
    const hit=groundHit(e)
    const span=controls.getDistance()
    if(hit&&grab.at){
      delta.subVectors(grab.at,hit)
    }else{
      directions()
      const unit=2*span*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight
      delta.copy(right).multiplyScalar((grab.x-e.clientX)*unit).addScaledVector(forward,(e.clientY-grab.y)*unit)
    }
    grab.x=e.clientX
    grab.y=e.clientY
    shift(delta.clampLength(0,span*.7))
    grab.at=groundHit(e)
  },true)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,true)
  canvas.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()})
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  document.addEventListener('keyup',e=>held.delete(e.code))
  return {
    clear,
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
