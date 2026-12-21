import {label,t} from '../i18n/runtime.js'
import menuText from '../i18n/en/survivalMenu.js'
import gameText from '../i18n/en/survival.js'
import {listeners} from '../engine/listeners.js'
import {prepareDash,readMovement,readStick,releaseDash} from './movement.js'
import {buyChest} from './progression.js'
import {triggerUltimate} from './ultimate.js'

const directions=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
export const indicators=[
  ['danger','Digit1',menuText.danger],['heal','Digit2',menuText.heal],
  ['player','Digit3',menuText.player],['foot','Digit4',menuText.foot],['map','KeyM',gameText.map]
]
export const markerTitle=title=>title===gameText.map?t('survival.map'):label('survivalMenu',title)
const markerKeys=new Map(indicators.map(([id,code])=>[code,id]))
const dashKeys=new Set(['ShiftLeft','ShiftRight'])

export function createControls(canvas,rig,active,notify){
  const events=listeners(),keys=new Set()
  const markers=Object.fromEntries(indicators.map(([id])=>[id,true]))
  let source=null,stick=null
  function reset(state,keepKeys=false){
    if(!keepKeys)keys.clear()
    if(!keepKeys||!state?.arrival)stick=null
    source=null
    const run=state?.input?state:active()
    if(!run)return
    run.dashPreview=null
    if(keepKeys&&run.arrival)return
    Object.assign(run.input,{x:0,z:0,hasPointer:false,stick:null})
  }
  function toggle(id){
    const entry=indicators.find(([key])=>key===id)
    if(!entry)return
    markers[id]=!markers[id]
    const name=markerTitle(entry[2])
    notify?.(markers[id]?t('survivalHud.toggleOn',{name}):t('survivalHud.toggleOff',{name}))
  }
  function target(e){
    const run=active()
    if(!run)return
    const r=canvas.getBoundingClientRect()
    const x=e.clientX-r.left,y=e.clientY-r.top
    if(stick?.id===e.pointerId){
      stick.dx=x-stick.x;stick.dy=y-stick.y
      return
    }
    const input=run.input
    input.px=x;input.py=y
    input.touch=e.pointerType==='touch'
    rig.pointer(x,y)
    input.hasPointer=true
    rig.aimAt(input)
  }
  function startDash(key){
    const run=active()
    if(!run||source||run.arrival)return false
    if(prepareDash(run)){source=key;return true}
    return false
  }
  function endDash(key){
    if(source!==key)return
    const run=active()
    source=null
    if(run)releaseDash(run)
  }
  function key(e){
    const run=active()
    if(!run)return
    if(directions.has(e.code)){
      e.preventDefault()
      keys.add(e.code)
      readMovement(run.input,keys)
      return
    }
    if(e.repeat||run.arrival)return
    if(dashKeys.has(e.code))startDash(e.code)
    else if(e.code==='Space'||e.code==='KeyE'){
      e.preventDefault()
      if(triggerUltimate(run))source=null
    }else if(e.code==='KeyF')buyChest(run)
    else if(markerKeys.has(e.code))toggle(markerKeys.get(e.code))
  }
  events.on(window,'keyup',e=>{
    keys.delete(e.code)
    if(dashKeys.has(e.code))endDash(e.code)
  })
  events.on(canvas,'pointermove',target)
  events.on(canvas,'pointerdown',e=>{
    const run=active()
    if(!run)return
    e.preventDefault()
    if(e.button!==0)return
    canvas.setPointerCapture?.(e.pointerId)
    if(e.pointerType==='touch'&&!stick&&e.offsetX<canvas.clientWidth*.44){
      stick={id:e.pointerId,x:e.offsetX,y:e.offsetY,dx:0,dy:0}
      run.input.stick=stick
      return
    }
    target(e)
    startDash(e.pointerId)
  })
  events.on(canvas,'pointerup',e=>{
    const run=active()
    if(!run)return
    if(stick?.id===e.pointerId){
      run.input.stick=stick=null
      return
    }
    if(e.button===0)endDash(e.pointerId)
    if(e.pointerType==='touch')run.input.hasPointer=false
  })
  events.on(canvas,'pointercancel',()=>reset())
  events.on(canvas,'pointerleave',e=>{
    if(e.pointerType==='touch')return
    const run=active()
    if(run&&!run.dashPreview)run.input.hasPointer=false
  })
  events.on(canvas,'contextmenu',e=>e.preventDefault())
  events.on(canvas,'wheel',e=>{
    if(!active())return
    e.preventDefault()
    if(!active().arrival)rig.zoomBy(e.deltaY*.016)
  },{passive:false})
  function update(run){
    if(stick)readStick(run.input,stick)
    else readMovement(run.input,keys)
    if(run.input.hasPointer)rig.aimAt(run.input)
  }
  return {key,update,reset,markers,toggle,startDash,endDash,dispose:events.dispose}
}
