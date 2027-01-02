import {listeners} from '../engine/listeners.js'
// Store a fraction of free space so the entire panel stays reachable after
// expanding the timeline, changing tools or resizing the window.
export function bindPanels(host){
  const events=listeners()
  const handle='header,.railHeading'
  let drag=null
  function raise(panel){
    for(const child of host.children)child.classList.toggle('front',child===panel)
  }
  events.on(host,'focusin',event=>raise(event.target.closest('#editor,#rail')))
  events.on(host,'pointerdown',event=>{
    const panel=event.target.closest('#editor,#rail')
    if(!panel||!event.isPrimary||event.button!==0)return
    raise(panel)
    const header=event.target.closest(handle)
    if(!header||event.target.closest('button'))return
    const box=panel.getBoundingClientRect(),area=host.getBoundingClientRect()
    drag={panel,id:event.pointerId,x:event.clientX-box.left+area.left,y:event.clientY-box.top+area.top,
      width:area.width-box.width,height:area.height-box.height}
    header.setPointerCapture(event.pointerId)
    panel.classList.add('moving')
  })
  const fraction=(offset,space)=>100*Math.min(1,Math.max(0,offset/space))+'%'
  events.on(host,'pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return
    const {panel,width,height,x,y}=drag
    if(width>0)panel.style.setProperty('--x',fraction(event.clientX-x,width))
    if(height>0)panel.style.setProperty('--y',fraction(event.clientY-y,height))
  })
  events.on(host,'lostpointercapture',event=>{
    if(!drag||event.pointerId!==drag.id)return
    drag.panel.classList.remove('moving')
    drag=null
  })
  events.on(host,'dblclick',event=>{
    if(!event.target.closest(handle)||event.target.closest('button'))return
    const panel=event.target.closest('#editor,#rail')
    panel.style.removeProperty('--x')
    panel.style.removeProperty('--y')
  })
  return Object.assign(raise,{dispose:events.dispose})
}
