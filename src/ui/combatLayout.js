// Keep the full canvas under the floating controls. Offset the lens, so a
// change in inspector width or timeline height never hides a combatant.
export function combatLayout(root,stage,current){
  const score=document.getElementById('score')
  const box=root.querySelector('aside'),header=box.querySelector('header')
  let drag=null
  function layout(){
    const take=current()
    if(!take)return
    const {width:w,height:h}=root.getBoundingClientRect()
    if(w<1||h<1)return
    const narrow=w<=760&&h>510
    const track=h-score.getBoundingClientRect().top+9
    root.style.setProperty('--cb-track',track+'px')
    const top=box.style.getPropertyValue('--cb-top')
    if(!narrow&&top)box.style.setProperty('--cb-top',Math.max(56,Math.min(parseFloat(top),score.offsetTop-box.offsetHeight-9))+'px')
    const r=box.getBoundingClientRect()
    const rail=box.hidden?0:narrow?0:r.width+18
    const foot=track+(narrow&&!box.hidden?r.height+6:0)
    take.framing.width=Math.max(.38,1-rail/w)
    take.framing.height=Math.max(.27,1-(foot+55)/h)
    take.framing.tracks=!score.classList.contains('collapsed')
    stage.camera.setViewOffset(w,h,Math.round((r.left<w*.33?-1:1)*rail*.5),Math.round((foot-50)*.5),w,h)
    stage.invalidate()
  }
  const obs=new ResizeObserver(layout)
  for(const node of [root,box,score])obs.observe(node)
  function dock(){
    box.style.removeProperty('--cb-left')
    box.style.removeProperty('--cb-top')
    layout()
  }
  header.onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0||innerWidth<=760)return
    const r=box.getBoundingClientRect()
    drag=[e.clientX-r.left,e.clientY-r.top]
    header.setPointerCapture(e.pointerId)
  }
  header.onpointermove=e=>{
    if(!drag)return
    box.style.setProperty('--cb-left',Math.max(6,Math.min(innerWidth-box.offsetWidth-6,e.clientX-drag[0]))+'px')
    box.style.setProperty('--cb-top',Math.max(56,Math.min(score.offsetTop-box.offsetHeight-9,e.clientY-drag[1]))+'px')
  }
  header.onlostpointercapture=()=>{drag=null;layout()}
  header.ondblclick=dock
  window.addEventListener('resize',dock)
  return {layout,dispose(){
    window.removeEventListener('resize',dock)
    header.onpointerdown=header.onpointermove=header.onlostpointercapture=header.ondblclick=null
    obs.disconnect()
    stage.camera.clearViewOffset()
  }}
}
