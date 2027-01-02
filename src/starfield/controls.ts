import {allocation} from './diverter.js'
import {trackedContact} from './approach.js'
import {touchHelm} from './touchHelm.js'
import {planeLevel} from './sectorRings.js'
import {clamp} from './tactics.js'

const shortcuts={Space:'planning',KeyU:'auto',Tab:'nextTarget',KeyC:'camera',KeyR:'scan',KeyP:'pause',KeyT:'track',KeyQ:'shields',
  KeyM:'chart',KeyX:'stop',KeyV:'volley',KeyZ:'slow',KeyH:'repair',KeyB:'flank',KeyE:'systems',KeyG:'holdRange'}
export const bankKeys=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal']
const movement=['KeyA','KeyD','KeyW','KeyS']

export function controls({root,stage,state,action,unlock=undefined}){
  const events=new AbortController(),pressed=new Set()
  let drag=null
  const hand=touchHelm({state,stage,action,steer})
  function listen(el,key,fn,options={}){
    el.addEventListener(key,fn,{...options,signal:events.signal})
  }
  function key(event){
    if(event.ctrlKey||event.metaKey||event.altKey)return
    const code=event.code
    if(code==='F1'||event.key==='?'){
      event.preventDefault()
      if(!event.repeat&&(!state.dialog||['pause','manual','tutorial'].includes(state.dialog))){
        action(['manual','tutorial'].includes(state.dialog)?'dismiss':'manual')
      }
      return
    }
    if(code==='Escape'){
      event.preventDefault()
      if(event.repeat)return
      if(state.dialog)return action('dismiss')
      if(state.battle)return action(state.systems?'systems':'pause')
      if(state.view==='departure')return action('return')
      if(state.view==='dock')return action('back')
      action('view',state.view==='map'&&state.departure===1?'orbit':'dock')
      return
    }
    if(state.dialog){
      if(code==='KeyP'&&state.dialog==='pause'&&!event.repeat)action('dismiss')
      if(state.dialog==='tutorial'&&(code==='Space'||code==='KeyT')){
        event.preventDefault()
        if(!event.repeat)action('engage')
      }
      return
    }
    if(code==='Space')event.preventDefault()
    if(event.repeat&&!movement.includes(code))return
    if(code==='KeyF')return action('full')
    if(!state.battle){
      if(code==='Space')return action('proceed')
      if(state.view!=='refit'&&['ArrowLeft','ArrowRight'].includes(code))action(code==='ArrowLeft'?'prev':'next')
      return
    }
    if(movement.includes(code)){
      event.preventDefault()
      pressed.add(code)
      return
    }
    if(['ArrowLeft','ArrowRight'].includes(code)&&!event.target?.matches?.('input')){
      const count=state.battle.units[0].spec.loadout.length
      event.preventDefault()
      if(count)action('selectOwn',(state.slot+(code==='ArrowRight'?1:-1)+count)%count)
      return
    }
    const slot=bankKeys.indexOf(code)
    if(!shortcuts[code]&&slot<0)return
    event.preventDefault()
    if(code==='KeyC'||code==='KeyM')endDrag()
    if(shortcuts[code])return action(shortcuts[code])
    const k=state.battle.units[0].spec.loadout.findIndex(g=>g.slot===slot)
    if(k>=0)action('fire',k)
  }

  function step(dt){
    const battle=state.battle
    if(!battle||battle.done||state.intro>0)return
    const pilot=battle.units[0]
    const turn=battle.plan?0:hand.turn||Number(pressed.has('KeyD'))-Number(pressed.has('KeyA'))
    const gas=Number(pressed.has('KeyW'))-Number(pressed.has('KeyS'))
    if(turn||gas)state.showPursuit=false
    if(turn){
      battle.course=null
      battle.cruise=battle.broadside=false
      battle.standoff=null
      state.waypoint=null
    }else if(battle.steer&&!battle.cruise&&battle.course===null){
      // Capture the release heading only when a new order hasn't taken over.
      battle.course=pilot.heading
    }
    battle.steer=turn
    if(gas){
      pilot.throttle=clamp(pilot.throttle+dt*gas*.54,0,1)
      if(battle.cruise)battle.course=pilot.heading
      battle.cruise=battle.broadside=false
      battle.standoff=null
    }
  }

  function steer(event,commit){
    const battle=state.battle
    if(!battle||state.intro>0||state.dialog||battle.done||stage.lens.cinema)return
    const box=root.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top
    const ship=battle.units[0],hit=stage.pick(battle,x,y,event.pointerType==='touch'?14:7)
    state.cursor=null
    if(hit){
      if(commit&&hit.action)action(hit.action,hit.value)
      return
    }
    const course=stage.lens.courseAt(ship,x,y,planeLevel(ship))
    if(!course)return
    const {heading:theta,range}=course
    if(commit){
      state.waypoint={x:ship.x+range*Math.cos(theta),z:ship.z+range*Math.sin(theta),
        heading:theta,start:ship.heading,at:state.elapsed}
      action('course',theta)
    }else state.cursor={heading:theta,range,at:state.elapsed}
  }
  function distribute(el,event){
    const box=el.getBoundingClientRect()
    action('route',allocation((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height))
  }
  listen(window,'keyup',event=>pressed.delete(event.code))
  listen(window,'blur',reset)
  listen(root,'click',event=>{
    const target=event.target
    if(target.closest('[data-power]')&&event.detail===0)return action('route',[4,4,4])
    const plan=target.dataset?.plan
    if(plan==='target'||plan==='deck'||plan==='yard'){
      const contact=plan==='target'?trackedContact(state.battle):null
      if(plan==='target'&&!contact?.scanned)return
      const box=target.getBoundingClientRect()
      const i=stage.mount((event.clientX-box.left)*230/box.width,(event.clientY-box.top)*230/box.height,contact?.id??0)
      if(i===-1)return
      if(plan!=='yard'){
        if(i===-2&&!contact)return action('systems')
        const actor=contact??state.battle.units[0]
        const slot=actor.spec.loadout.findIndex(g=>g.slot===i)
        if(slot>=0)action(contact?'selectGun':'selectOwn',slot)
        return
      }
      if(state.view==='refit'||state.preview===state.save.ship)return action('edit',i)
      if(i>=0)action('rack',i)
      return
    }
    const button=target.closest('button[data-sf]')
    if(button?.dataset.sf==='routeTip'){
      const id=Number(button.dataset.value)
      return action('route',[0,1,2].map(n=>n===id?8:2))
    }
    if(button&&!button.disabled)action(button.dataset.sf,button.dataset.value)
  })
  listen(root,'input',event=>{
    const input=event.target
    if(input.matches('[data-sf-music]')){
      const value=input.value+'%'
      input.style.setProperty('--level',value)
      input.parentNode.querySelector('[data-sf-music-value]').value=value
      action('music',input.valueAsNumber/100)
      return
    }
    if(input.matches('[data-speed]'))action('speed',input.valueAsNumber/100)
    if(input.matches('[data-bus]'))action('power',{index:Number(input.dataset.bus),amount:input.valueAsNumber})
    if(input.matches('[data-setting]'))action(input.dataset.setting,input.valueAsNumber)
  })
  listen(root,'change',event=>{
    if(event.target.matches('[data-sf-music]'))action('saveMusic')
  })
  listen(root,'pointerdown',event=>{
    unlock()
    const target=event.target
    if(event.button===1&&target.matches('[data-space]')){
      event.preventDefault()
      if(drag||state.dialog||state.intro||!state.battle||state.battle.done||!stage.lens.chasing)return
      clearCursor()
      target.setPointerCapture(event.pointerId)
      target.dataset.looking=''
      drag={view:target,x:event.clientX,y:event.clientY,id:event.pointerId}
      return stage.lens.orbit.hold(state.battle.units[0])
    }
    if(event.button||state.dialog||drag?.view||hand.down(event))return
    const power=target.closest('[data-power]')
    if(power){
      event.preventDefault()
      power.setPointerCapture(event.pointerId)
      drag={power,id:event.pointerId}
      return distribute(power,event)
    }
    if(target.matches('[data-orbit]')){
      target.setPointerCapture(event.pointerId)
      drag={x:event.clientX,y:event.clientY,id:event.pointerId}
    }
    if(target.matches('[data-space]'))steer(event,true)
  })
  // Prevent native middle-click autoscroll, including on Windows.
  listen(root,'mousedown',event=>{
    if(event.button===1&&event.target.matches('[data-space]'))event.preventDefault()
  })
  function endDrag(){
    const current=drag
    drag=null
    if(!current?.view)return
    stage.lens.orbit.release()
    delete current.view.dataset.looking
    if(current.view.hasPointerCapture?.(current.id))current.view.releasePointerCapture(current.id)
  }
  function reset(){
    pressed.clear()
    endDrag()
    hand.reset()
    clearCursor()
  }
  function clearCursor(){
    state.cursor=null
    stage.unhover()
  }
  listen(root,'pointerleave',clearCursor)
  listen(root,'pointermove',event=>{
    if(hand.move(event))return
    if(drag?.id!==event.pointerId){
      if(event.target.matches('[data-space]')&&event.pointerType!=='touch')steer(event,false)
      else clearCursor()
      return
    }
    if(drag.power)return distribute(drag.power,event)
    if(drag.view&&((event.buttons&4)===0||!stage.lens.orbit.held))return endDrag()
    const rig=drag.view?stage.lens.orbit:stage.lens
    rig.drag(event.clientX-drag.x,event.clientY-drag.y)
    drag.x=event.clientX
    drag.y=event.clientY
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(root,name,event=>{
    if(event.pointerId===drag?.id)endDrag()
    hand.up(event)
  })
  listen(root,'dblclick',event=>{
    if(state.battle&&!state.intro&&event.target.matches('[data-space]')){
      const box=root.getBoundingClientRect()
      const hit=stage.pick(state.battle,event.clientX-box.left,event.clientY-box.top)
      if(hit?.action==='target'&&!state.battle.cruise)action('track')
    }
  })
  listen(root,'wheel',event=>{
    if(state.dialog||event.ctrlKey||event.metaKey||!event.target.matches('[data-orbit],[data-space]'))return
    const factor=event.deltaMode===1?32:event.deltaMode===2?120:1
    // Browsers often translate Shift+wheel into a horizontal delta.
    const delta=clamp((event.deltaY||(event.shiftKey?event.deltaX:0))*factor,-150,150)
    if(!delta)return
    event.preventDefault()
    stage.lens.scale(Math.exp(-delta*.0015))
  },{passive:false})
  return {key,step,reset,dispose(){endDrag();events.abort()}}
}
