import {hasTarget,clamp} from '../effects/ballistics/plan.js'
// Keep OrbitControls drag, wheel and multi-touch gestures independent of aim.
export function bindAim(canvas,getState,pick,fire){
  let down
  canvas.addEventListener('pointerdown',e=>{
    down=e.button===0&&e.isPrimary!==false?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  })
  const moved=e=>!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5
  canvas.addEventListener('pointermove',e=>{if(moved(e))down=null})
  canvas.addEventListener('pointercancel',()=>down=null)
  canvas.addEventListener('pointerup',e=>{
    if(moved(e))return
    down=null
    const s=getState()
    if(s.main===false||!(s.kind==='bastion'||s.kind==='volley'&&hasTarget(s)))return
    const r=canvas.getBoundingClientRect()
    const uv=pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
    if(!uv||!uv.every(Number.isFinite))return
    const limit=s.kind==='bastion'?1.65:1.07
    const [x,y]=uv.map(n=>Math.round(clamp(n,-limit,limit)*100)/100)
    if(s.kind==='volley')fire({aim:'focus',aimX:x,aimY:y},0)
    else{
      const breakApart=s.shieldMode==='break'
      fire({impactX:x,impactY:y,impactZ:uv[2],shieldMode:breakApart?'break':'impact',force:s.force||1,loop:!breakApart,repeat:breakApart?s.repeat:true},.36)
    }
  })
}
