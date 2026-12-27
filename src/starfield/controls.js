import {allocation} from './diverter.js'
import {planeLevel} from './sectorRings.js'
import {clamp} from './tactics.js'

const shortcuts={Space:'auto',Tab:'nextTarget',KeyC:'camera',KeyR:'scan',KeyP:'pause',KeyT:'track',KeyQ:'shields',
  KeyM:'chart',KeyX:'stop',KeyV:'volley',KeyZ:'slow',KeyH:'repair',KeyB:'flank',KeyE:'systems',KeyG:'holdRange'}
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
    if(!shortcuts[code]&&!/^Digit[1-5]$/.test(code))return
    event.preventDefault()
    if(shortcuts[code])return action(shortcuts[code])
    const k=state.battle.units[0].spec.loadout.findIndex(g=>g.slot===Number(code.at(-1))-1)
    if(k>=0)action('fire',k)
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
      battle.standoff=null
      battle.steer=turn
    }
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
  listen(window,'blur',()=>{pressed.clear();drag=null})
  listen(root,'click',event=>{
    const target=event.target
    if(target.closest('[data-power]')&&event.detail===0)return action('route',[4,4,4])
    if(target.matches('canvas[data-plan=yard],canvas[data-plan=deck]')){
      const box=target.getBoundingClientRect()
      const i=stage.mount((event.clientX-box.left)*230/box.width,(event.clientY-box.top)*230/box.height)
      if(i===-1)return
      if(target.dataset.plan==='deck'){
        if(i===-2)return action('systems')
        const slot=state.battle.units[0].spec.loadout.findIndex(g=>g.slot===i)
        if(slot>=0)action('selectOwn',slot)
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
    if(input.matches('[data-speed]'))action('speed',input.valueAsNumber/100)
    if(input.matches('[data-bus]'))action('power',{index:Number(input.dataset.bus),amount:input.valueAsNumber})
    if(input.matches('[data-setting]'))action(input.dataset.setting,input.valueAsNumber)
  })
  listen(root,'pointerdown',event=>{
    unlock()
    if(event.button||state.dialog)return
    const target=event.target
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
  function clearCursor(){
    state.cursor=null
    stage.unhover()
  }
  listen(root,'pointerleave',clearCursor)
  listen(root,'pointermove',event=>{
    if(drag?.id!==event.pointerId){
      if(event.target.matches('[data-space]')&&event.pointerType!=='touch')steer(event,false)
      else clearCursor()
      return
    }
    if(drag.power)return distribute(drag.power,event)
    stage.lens.drag(event.clientX-drag.x,event.clientY-drag.y)
    drag.x=event.clientX
    drag.y=event.clientY
  })
  listen(root,'lostpointercapture',()=>{drag=null})
  listen(root,'dblclick',event=>{
    if(state.battle&&!state.intro&&event.target.matches('[data-space]')){
      const box=root.getBoundingClientRect()
      const hit=stage.pick(state.battle,event.clientX-box.left,event.clientY-box.top)
      if(hit?.action==='target'&&!state.battle.cruise)action('track')
    }
  })
  listen(root,'wheel',event=>{
    if(state.dialog||!event.target.matches('[data-orbit],[data-space]'))return
    event.preventDefault()
    stage.lens.scale(Math.exp(-clamp(event.deltaY,-150,150)*.0015))
  },{passive:false})
  return {key,step,reset:()=>{pressed.clear();drag=null;clearCursor()},dispose:()=>events.abort()}
}
