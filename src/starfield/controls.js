import {clamp} from './tactics.js'

const shortcuts={Space:'auto',Tab:'nextTarget',KeyC:'camera',KeyR:'scan',KeyP:'pause',KeyT:'track',KeyQ:'shields',
  KeyM:'chart',KeyX:'stop',KeyV:'volley',KeyZ:'slow',KeyH:'repair',KeyB:'flank'}
const movement=['KeyA','KeyD','KeyW','KeyS']

export function controls({root,stage,state,action,unlock}){
  const events=new AbortController(),pressed=new Set()
  let drag=null
  function listen(el,key,fn,options={}){
    el.addEventListener(key,fn,{...options,signal:events.signal})
  }
  function key(event){
    if(event.ctrlKey||event.metaKey||event.altKey)return
    const code=event.code
    if(code==='Escape'){
      event.preventDefault()
      if(!event.repeat)action(state.dialog?'dismiss':state.battle?'pause':state.view==='hangar'?'back':'view','hangar')
      return
    }
    if(state.dialog){
      if(code==='KeyP'&&state.dialog==='pause'&&!event.repeat)action('dismiss')
      return
    }
    if(event.repeat&&!movement.includes(code))return
    if(code==='KeyF')return action('full')
    if(!state.battle){
      if(state.view!=='refit'&&['ArrowLeft','ArrowRight'].includes(code))action(code==='ArrowLeft'?'prev':'next')
      return
    }
    if(movement.includes(code)){
      event.preventDefault()
      pressed.add(code)
      return
    }
    if(!shortcuts[code]&&!/^Digit[1-5]$/.test(code))return
    event.preventDefault()
    action(shortcuts[code]??'fire',Number(code.at(-1))-1)
  }

  function step(dt){
    const battle=state.battle
    if(!battle||battle.done||state.intro>0)return
    const pilot=battle.units[0]
    const turn=Number(pressed.has('KeyD'))-Number(pressed.has('KeyA'))
    const gas=Number(pressed.has('KeyW'))-Number(pressed.has('KeyS'))
    if(turn||battle.steer){
      battle.course=pilot.heading
      battle.cruise=battle.broadside=false
      battle.steer=turn
    }
    if(gas){
      pilot.throttle=clamp(pilot.throttle+dt*gas*.54,0,1)
      if(battle.cruise&&!battle.broadside)battle.course=pilot.heading
      battle.cruise=false
    }
  }

  listen(window,'keyup',event=>pressed.delete(event.code))
  listen(window,'blur',()=>{pressed.clear();drag=null})
  listen(root,'click',event=>{
    const button=event.target.closest('button[data-sf]')
    if(button&&!button.disabled)action(button.dataset.sf,button.dataset.value)
  })
  listen(root,'input',event=>{
    const input=event.target
    if(input.matches('[data-speed]'))action('speed',input.valueAsNumber/100)
    if(input.matches('[data-bus]'))action('power',{index:Number(input.dataset.bus),amount:input.valueAsNumber})
    if(input.matches('[data-setting]'))action(input.dataset.setting,input.valueAsNumber)
  })
  listen(root,'pointerdown',event=>{
    unlock()
    if(event.button||state.dialog)return
    const target=event.target
    if(target.matches('[data-orbit]')){
      target.setPointerCapture(event.pointerId)
      drag={x:event.clientX,y:event.clientY,id:event.pointerId}
    }
    const battle=state.battle
    if(!battle||state.intro>0||!target.matches('[data-space]'))return
    const box=root.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top
    const hit=stage.pick(battle,x,y)
    if(hit)return action(hit.action,hit.value)
    const ship=battle.units[0],point=stage.lens.world(x,y,ship.y)
    if(point)return action('course',Math.atan2(point.z-ship.z,point.x-ship.x))
    if(stage.lens.chasing)action('course',ship.heading+(x/box.width-.5)*Math.PI*.83)
  })
  listen(root,'pointermove',event=>{
    if(drag?.id!==event.pointerId)return
    stage.lens.drag(event.clientX-drag.x,event.clientY-drag.y)
    drag.x=event.clientX
    drag.y=event.clientY
  })
  listen(root,'lostpointercapture',()=>{drag=null})
  listen(root,'wheel',event=>{
    if(state.dialog||!event.target.matches('[data-orbit],[data-space]'))return
    event.preventDefault()
    stage.lens.scale(Math.exp(-clamp(event.deltaY,-150,150)*.0015))
  },{passive:false})
  return {key,step,reset:()=>pressed.clear(),dispose:()=>events.abort()}
}
