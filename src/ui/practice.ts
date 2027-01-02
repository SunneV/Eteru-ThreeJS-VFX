import {listeners} from '../engine/listeners.js'
// Practice uses the same seekable take as the editor. Only player input and
// the offset in the training arena depend on real time.
// Practice is parked until manual controls have their own production pass.
export const manualControlEnabled=false
const keys=new Set(['KeyW','KeyS','KeyA','KeyD'])
export function practiceInput(){
  const held=new Set()
  const frame={x:0,z:0,speed:0,moving:0,charge:0,active:false,time:0,hits:0,power:1,windup:0,dt:0}
  let pressing=false,queued=0,heldFor=0,attackTime=0
  function key(code,down){
    if(!keys.has(code))return false
    if(down)held.add(code)
    else held.delete(code)
    return true
  }
  function press(){
    pressing=true
    heldFor=0
  }
  function start(power){
    frame.active=true
    attackTime=(power-1)*frame.windup
    frame.power=power
    frame.hits++
    queued=0
  }
  function release(){
    if(!pressing)return
    pressing=false
    const power=1+frame.charge
    if(frame.active)queued=power
    else start(power)
    frame.charge=heldFor=0
  }
  function cancel(){
    held.clear()
    pressing=false
    queued=heldFor=frame.charge=0
  }
  function advance(dt,span,windup=.16){
    dt=Math.min(.09,Math.max(0,dt))
    frame.dt=dt
    const dx=Number(held.has('KeyW'))-Number(held.has('KeyS'))
    const dz=Number(held.has('KeyD'))-Number(held.has('KeyA'))
    const distance=Math.hypot(dx,dz)
    frame.speed+=(Number(distance>0)-frame.speed)*(1-Math.exp(-dt*18))
    const stride=dt*(frame.active?2.45:5.6)*frame.speed/Math.max(1,distance)
    const clamp=n=>Math.min(18,Math.max(-18,n))
    frame.x=clamp(frame.x+dx*stride)
    frame.z=clamp(frame.z+dz*stride)
    frame.moving+=dt*13*frame.speed
    frame.windup=span*windup
    if(pressing){
      heldFor+=dt
      frame.charge=Math.min(1,Math.max(0,(heldFor-.13)/.84))
    }
    if(frame.active){
      attackTime+=dt
      const fraction=attackTime/span
      if(queued&&fraction>=.72)start(queued)
      else if(fraction>=1)frame.active=false
    }
    frame.time=frame.active?attackTime:frame.charge*windup*span
    return frame
  }
  return {frame,key,press,release,cancel,advance}
}

export function bindPractice(canvas,current){
  const events=listeners()
  events.on(canvas,'pointerdown',e=>{
    if(!current()||e.button!==0)return
    e.preventDefault();e.stopImmediatePropagation()
    canvas.setPointerCapture?.(e.pointerId)
    current().press()
  },true)
  events.on(canvas,'pointerup',e=>{
    if(!current()||e.button!==0)return
    e.stopImmediatePropagation()
    current().release()
  },true)
  events.on(canvas,'pointercancel',()=>current()?.cancel())
  events.on(document,'keyup',e=>current()?.key(e.code,false))
  events.on(window,'blur',()=>current()?.cancel())
  events.on(document,'visibilitychange',()=>current()?.cancel())
  return events.dispose
}
