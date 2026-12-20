import {listeners} from '../engine/listeners.js'
import {runtimeOf} from '../core/registry.js'

const clamp=(a,b,c)=>Math.min(c,Math.max(b,a))
// Keep OrbitControls drag, wheel and multi-touch gestures independent of aim.
export function bindAim(canvas,getState,pick,fire){
  const events=listeners()
  let down
  events.on(canvas,'pointerdown',e=>{
    down=e.button===0&&e.isPrimary!==false?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  })
  const moved=e=>!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5
  events.on(canvas,'pointermove',e=>{if(moved(e))down=null})
  events.on(canvas,'pointercancel',()=>down=null)
  events.on(canvas,'pointerup',e=>{
    if(moved(e))return
    down=null
    const s=getState()
    if(!s)return
    // A kind that can be aimed declares pick.active, limit and aim.
    const aim=runtimeOf(s.kind).pick
    if(s.main===false||!aim?.active?.(s))return
    const r=canvas.getBoundingClientRect()
    const uv=pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
    if(!uv||!uv.every(Number.isFinite))return
    const [x,y]=uv.map(n=>Math.round(clamp(n,-aim.limit,aim.limit)*100)/100)
    fire(...aim.aim(s,x,y,uv))
  })
  return events.dispose
}
