import {listeners} from '../engine/listeners.js'

const SLOP=16
export const handheld=()=>!!globalThis.matchMedia?.('(pointer:coarse)').matches

// Phones and tablets. Marks the root with `svTouch` while fingers play, lets
// several fingers press buttons and opens the first run in full screen.
export function createTouch(root,press){
  const events=listeners(),held=new Map(),page=document.documentElement
  let on=handheld(),opened=false,refused=false
  const turns=()=>on&&!refused&&!!page.requestFullscreen&&!!globalThis.screen?.orientation?.lock
  function mark(value){
    on=value
    root.classList.toggle('svTouch',on)
    root.classList.toggle('svTurns',turns())
  }
  // Hybrids switch whenever the player changes hands.
  events.on(root,'pointerdown',e=>{
    if(e.pointerType==='touch'||e.pointerType==='mouse')mark(e.pointerType==='touch')
  },true)

  // Browsers only click for a lone finger. With a thumb on the stick the
  // second one gets nothing, so its buttons are pressed from here.
  events.on(root,'touchstart',e=>{
    for(const {identifier,target,clientX,clientY} of e.changedTouches){
      const button=target.closest?.('button[data-do]')
      if(!button)continue
      if(button.dataset.do==='ultimate'){
        e.preventDefault()
        press(button)
      }else held.set(identifier,{button,x:clientX,y:clientY,shared:false})
    }
    if(e.touches.length>1)for(const finger of held.values())finger.shared=true
  },{passive:false})
  events.on(root,'touchend',e=>{
    for(const {identifier,clientX,clientY} of e.changedTouches){
      const finger=held.get(identifier)
      held.delete(identifier)
      if(!finger?.shared||!finger.button.isConnected)continue
      if(Math.hypot(clientX-finger.x,clientY-finger.y)>SLOP)continue
      e.preventDefault()
      press(finger.button)
    }
  },{passive:false})
  events.on(root,'touchcancel',e=>{
    for(const {identifier} of e.changedTouches)held.delete(identifier)
  })

  // Only a tap may ask for this. A player who leaves full screen keeps that
  // choice. A locked screen ignores how the phone is held, so the game needs
  // its own way to turn. Devices that refuse the lock follow the hand.
  function turn(upright){
    opened=true
    Promise.resolve(document.fullscreenElement||page.requestFullscreen({navigationUI:'hide'})).then(()=>
      globalThis.screen?.orientation?.lock?.(upright?'portrait':'landscape')).catch(error=>{
      refused=error?.name==='NotSupportedError'
      mark(on)
    })
  }
  function enter(upright){
    if(on&&!opened&&!document.fullscreenElement&&page.requestFullscreen)turn(upright)
  }
  function dispose(){
    events.dispose()
    held.clear()
    if(opened&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }
  const installed=()=>!!globalThis.navigator?.standalone||!!globalThis.matchMedia?.('(display-mode:standalone)').matches
  const iphone=()=>/iPhone|iPod/.test(globalThis.navigator?.userAgent)
  mark(on)
  return {
    get on(){return on},
    get turns(){return turns()},
    get upright(){return !!globalThis.matchMedia?.('(orientation:portrait)').matches},
    // Safari on iPhone has no full screen for pages, only for installed ones.
    get install(){return on&&iphone()&&!page.requestFullscreen&&!installed()},
    enter,turn,dispose
  }
}
