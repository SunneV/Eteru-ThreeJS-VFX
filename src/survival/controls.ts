import {label,t} from '../i18n/runtime.js'
import menuText from '../i18n/en/survivalMenu.js'
import gameText from '../i18n/en/survival.js'
import {listeners} from '../engine/listeners.js'
import {aimSwipe,prepareDash,readMovement,readStick,releaseDash} from './movement.js'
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

// Thumb stick, in CSS pixels. The base follows a thumb that slides past the
// rim, so turning back always answers at once.
const STICK_REACH=58
const TAP_MOVE=10,TAP_TIME=200
// The lower left corner belongs to the thumb while no stick is held. Every
// other touch points at the ground.
export const onPad=(x,y,width,height)=>height>width?
  x<width*.5&&y>height*.54:x<width*.42&&y>height*.2

// Two thumbs play from their own corners. Two fingers that come down together
// anywhere else belong to one hand, and that hand zooms.
const TOGETHER=300,SPREAD=16
export const thumbs=(a,b,width,height)=>height>width?
  Math.min(a.fromY,b.fromY)>height*.54&&(a.fromX<width*.5)!==(b.fromX<width*.5):
  Math.min(a.fromX,b.fromX)<width*.34&&Math.max(a.fromX,b.fromX)>width*.66

export function steer(stick,x,y){
  const dx=x-stick.x,dy=y-stick.y,far=Math.hypot(dx,dy)
  const keep=far>STICK_REACH?STICK_REACH/far:1
  stick.moved=Math.max(stick.moved,far)
  stick.dx=dx*keep
  stick.dy=dy*keep
  stick.x=x-stick.dx
  stick.y=y-stick.dy
}

export function createControls(canvas,rig,active,notify?){
  const events=listeners(),keys=new Set(),fingers=new Map()
  const markers=Object.fromEntries(indicators.map(([id])=>[id,true]))
  let source=null,stick=null,aim=null,gap=0
  function reset(state?,keepKeys=false){
    if(!keepKeys)keys.clear()
    if(!keepKeys||!state?.arrival)stick=null
    source=null
    gap=0
    fingers.clear()
    const run=state?.input?state:active()
    if(aim&&run)drop(run)
    aim=null
    if(!run)return
    run.dashPreview=null
    if(keepKeys&&run.arrival)return
    Object.assign(run.input,{x:0,z:0,hasPointer:false,stick:null,swipe:null})
  }
  function toggle(id){
    const entry=indicators.find(([key])=>key===id)
    if(!entry)return
    markers[id]=!markers[id]
    const name=markerTitle(entry[2])
    notify?.(markers[id]?t('survivalHud.toggleOn',{name}):t('survivalHud.toggleOff',{name}))
  }
  function place(e){
    const r=canvas.getBoundingClientRect()
    return [e.clientX-r.left,e.clientY-r.top]
  }
  function point({input},x,y,touch){
    input.px=x;input.py=y
    input.touch=touch
    rig.pointer(x,y)
    input.hasPointer=true
    rig.aimAt(input)
  }
  function takeStick({input},e,x,y){
    if(stick||!onPad(x,y,canvas.clientWidth,canvas.clientHeight))return false
    stick={id:e.pointerId,x,y,dx:0,dy:0,moved:0,since:e.timeStamp}
    input.stick=stick
    input.touch=true
    return true
  }
  // The other thumb swipes anywhere: the way and the length of the swipe are
  // the dash, seen from the hero. A finger that stays put means its own spot.
  function follow(run){
    if(aim.swipe)aimSwipe(run,aim)
    else point(run,aim.x,aim.y,true)
  }
  function drag(run,x,y){
    aim.dx=x-aim.x
    aim.dy=y-aim.y
    if(Math.hypot(aim.dx,aim.dy)>TAP_MOVE)aim.swipe=true
    if(aim.swipe)run.input.swipe=aim
  }
  function drop(run){
    aim=null
    run.input.swipe=null
    run.input.hasPointer=false
  }
  // The hand lets go of the stick and the dash it may have touched on the way.
  function pinch(run){
    const [a,b,more]=fingers.values()
    if(!b||more)return gap>0
    const now=Math.hypot(a.x-b.x,a.y-b.y)
    if(!gap){
      const start=Math.hypot(a.fromX-b.fromX,a.fromY-b.fromY)
      if(Math.abs(now-start)<SPREAD||Math.abs(a.since-b.since)>TOGETHER)return false
      if(thumbs(a,b,canvas.clientWidth,canvas.clientHeight))return false
      // A resting thumb on the pad steers. Only a moving pair is a pinch there.
      const against=(a.x-a.fromX)*(b.x-b.fromX)+(a.y-a.fromY)*(b.y-b.fromY)
      if(stick&&against>=0)return false
      if(aim){
        if(source===aim.id)source=run.dashPreview=null
        drop(run)
      }
      run.input.stick=stick=null
      gap=start
    }
    if(!run.arrival)rig.pinch(gap/Math.max(now,1))
    gap=Math.max(now,1)
    return true
  }
  function lift(id){
    const zooming=gap>0
    fingers.delete(id)
    if(!fingers.size)gap=0
    return zooming
  }
  function startDash(key){
    const run=active()
    if(!run||source!=null||run.arrival)return false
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
  events.on(canvas,'pointermove',e=>{
    const run=active()
    if(!run)return
    const [x,y]=place(e),touch=e.pointerType==='touch',finger=fingers.get(e.pointerId)
    if(finger){
      finger.x=x
      finger.y=y
      if(pinch(run))return
    }
    if(stick?.id===e.pointerId)steer(stick,x,y)
    // A thumb that rested on the pad behind a menu goes on steering.
    else if(touch&&aim?.id!==e.pointerId)takeStick(run,e,x,y)
    else if(touch)drag(run,x,y)
    else point(run,x,y,false)
  })
  events.on(canvas,'pointerdown',e=>{
    const run=active()
    if(!run)return
    e.preventDefault()
    if(e.button!==0)return
    canvas.setPointerCapture?.(e.pointerId)
    const [x,y]=place(e),touch=e.pointerType==='touch'
    if(touch){
      if(gap)return
      fingers.set(e.pointerId,{fromX:x,fromY:y,x,y,since:e.timeStamp})
      // The dash itself waits until the finger swipes, rests or lifts.
      if(!takeStick(run,e,x,y)&&!aim)aim={id:e.pointerId,x,y,dx:0,dy:0,swipe:false,since:e.timeStamp}
      return
    }
    point(run,x,y,false)
    startDash(e.pointerId)
  })
  events.on(canvas,'pointerup',e=>{
    const run=active(),zoomed=lift(e.pointerId)
    if(!run||zoomed)return
    if(stick?.id===e.pointerId){
      const {x,y,moved,since}=stick
      run.input.stick=stick=null
      // A short tap means the same on the pad as anywhere else.
      if(aim||moved>TAP_MOVE||e.timeStamp-since>TAP_TIME)return
      point(run,x,y,true)
      if(startDash(e.pointerId))endDash(e.pointerId)
      run.input.hasPointer=false
      return
    }
    if(aim?.id===e.pointerId){
      // Back at the start means changed one's mind.
      const cancel=aim.swipe&&Math.hypot(aim.dx,aim.dy)<TAP_MOVE
      if(cancel){
        if(source===aim.id)source=run.dashPreview=null
      }else{
        follow(run)
        startDash(aim.id)
        endDash(aim.id)
      }
      drop(run)
      return
    }
    if(e.button===0)endDash(e.pointerId)
  })
  // The system may take one finger away. The others keep playing.
  events.on(canvas,'pointercancel',e=>{
    const run=active()
    lift(e.pointerId)
    if(!run||e.pointerType!=='touch'){reset();return}
    if(stick?.id===e.pointerId)run.input.stick=stick=null
    if(aim?.id!==e.pointerId)return
    if(source===aim.id)source=run.dashPreview=null
    drop(run)
  })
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
    if(aim){
      if(!aim.swipe&&performance.now()-aim.since<TAP_TIME)return
      follow(run)
      // A finger that came down too early waits for the next charge.
      startDash(aim.id)
    }else if(run.input.hasPointer)rig.aimAt(run.input)
  }
  return {key,update,reset,markers,toggle,startDash,endDash,dispose:events.dispose}
}
