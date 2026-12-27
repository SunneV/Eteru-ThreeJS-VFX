import {button,icon,label} from './instruments.js'
import {clamp} from './tactics.js'

export function touchControls(){
  return '<div class="sf-hand">'+
    button('volley',icon('pulse'),{hint:label('volley'),style:'sf-touch-fire'})+
    '<div class="sf-stick" aria-hidden="true"><i></i><b></b></div></div>'
}

// A tap commits a waypoint only on release. The second finger can always
// turn a pending tap into a pinch without issuing an order to the pilot.
export function touchHelm({state,stage,action,steer}){
  const tapRadius=10
  let thumb=null,pinch=0
  const fingers=new Map()
  function span(){
    const [a,b]=fingers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function down(event){
    if(event.pointerType!=='touch')return false
    const node=event.target.closest('.sf-stick,[data-space],[data-orbit]')
    if(!node)return false
    event.preventDefault()
    const {pointerId:id,clientX:x,clientY:y}=event
    if(node.matches('.sf-stick')){
      if(thumb||!state.battle||state.intro||state.battle.done)return true
      const box=node.getBoundingClientRect()
      node.setPointerCapture(id)
      thumb={node,id,x:box.left+box.width*.5,y:box.top+box.height*.5,r:box.width*.38,
        speed:state.battle.units[0].throttle,turn:0}
      node.classList.add('is-held')
      move(event)
    }else if(fingers.size<2){
      node.setPointerCapture(id)
      fingers.set(id,{x,y,x0:x,y0:y,orbit:node.hasAttribute('data-orbit'),tap:true})
      if(fingers.size===2){
        for(const tip of fingers.values())tip.tap=false
        pinch=span()
      }
    }
    return true
  }
  function move(event){
    const {pointerId:id,clientX:x,clientY:y}=event
    if(thumb?.id===id){
      const dx=(x-thumb.x)/thumb.r,dy=(y-thumb.y)/thumb.r
      const norm=Math.max(1,Math.hypot(dx,dy))
      const dead=v=>Math.sign(v)*clamp((Math.abs(v)-.14)/.86,0,1)
      thumb.turn=dead(dx)
      const thrust=dead(-dy)
      if(thrust)action('speed',clamp(thumb.speed+thrust,0,1))
      thumb.node.style.setProperty('--x',dx/norm*thumb.r+'px')
      thumb.node.style.setProperty('--y',dy/norm*thumb.r+'px')
      return true
    }
    const tip=fingers.get(id)
    if(!tip)return false
    const dx=x-tip.x,dy=y-tip.y
    tip.x=x
    tip.y=y
    if(Math.hypot(x-tip.x0,y-tip.y0)>tapRadius)tip.tap=false
    if(fingers.size===2){
      const next=span()
      if(pinch>=8&&next>=8)stage.lens.scale(clamp(next/pinch,.74,1.35))
      pinch=next
    }else if(tip.orbit)stage.lens.drag(dx,dy)
    return true
  }
  function lift(){
    if(!thumb)return
    thumb.node.classList.remove('is-held')
    thumb.node.style.removeProperty('--x')
    thumb.node.style.removeProperty('--y')
    thumb=null
  }
  function up(event){
    if(event.pointerId===thumb?.id)return lift()
    const finger=fingers.get(event.pointerId)
    fingers.delete(event.pointerId)
    if(!finger?.tap||finger.orbit||event.type!=='pointerup')return
    if(Math.hypot(event.clientX-finger.x0,event.clientY-finger.y0)<=tapRadius)steer(event,true)
  }
  return {down,move,up,get turn(){return thumb?.turn??0},reset(){lift();fingers.clear();pinch=0}}
}
