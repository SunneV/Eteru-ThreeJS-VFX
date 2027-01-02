import {t} from '../i18n/runtime.js'
import {duplicateTrack as duplicate} from '../core/creativeGroups.js'
import {sameData} from './editorData.js'
import {layerLimit,moveBeat,moveClip,moveCue,reorder,spanOf} from './trackEdits.js'
import {pct,seconds,updateClips} from './trackView.js'

export function createTrackGestures(model){
  const {findRow,composition,select,commit,onSeek,onHoverLayer,onPreviewDoc,onDragging,
    fraction,insertionIndex,insertionLine,message}=model
  let drag=null,hovered=null,releaseId=0
  function pointerDown(e){
    const {host,ui,doc,duration,playhead}=model
    if(drag||e.button!==0||!ui)return
    const handle=e.target.closest('[data-nle-drag],[data-nle-beat]')
    const row=findRow(e.target)
    if(!handle&&!e.target.closest('.nleRuler')){
      if(row?.editable&&composition()&&!e.target.closest('button'))select(row.targetName)
      return
    }
    const beat=handle?.dataset.nleBeat
    const operation=beat?'beat':handle?.dataset.nleDrag??'scrub'
    const name=handle?.dataset.layerAs
    if(operation!=='scrub'&&!composition())return
    const index=doc?.layers?.findIndex(l=>l.as===name)
    if(name&&index<0)return
    e.preventDefault();e.stopPropagation()
    const target=handle?.closest('button')??host
    target.setPointerCapture?.(e.pointerId)
    target.focus?.({preventScroll:true})
    drag={operation,beat,name,index,target,id:e.pointerId,x:e.clientX,y:e.clientY,playhead,duration,
      scroll:ui.scroller.scrollLeft,width:Math.max(1,ui.canvas.getBoundingClientRect().width),
      cue:row?.cue,copy:!!name&&operation==='move'&&e.altKey&&doc.layers.length<layerLimit}
    if(operation==='scrub')onSeek?.(fraction(e.clientX)*duration)
    else if(name)select(name)
  }
  function pointerMove(e){
    const {host,ui,doc,duration}=model
    if(!drag){
      const row=findRow(e.target)
      const name=composition()&&row?.category==='layer'?row.targetName:null
      if(hovered!==name){hovered=name;onHoverLayer?.(name)}
      return
    }
    if(drag.id!==e.pointerId)return
    e.preventDefault()
    if(drag.operation==='scrub'){onSeek?.(fraction(e.clientX)*duration);return}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.before){
      if(Math.abs(drag.operation==='order'?dy:dx)<2)return
      // Installed editor documents are immutable. Standalone callers can
      // still mutate the source between events, so snapshot those explicitly.
      drag.before=model.revision===undefined?structuredClone(doc):doc
      drag.base=drag.before
      if(drag.copy){
        drag.base=duplicate(drag.before,drag.index)
        drag.name=drag.base.layers[++drag.index].as
        const src=ui.byName.get(drag.base.layers[drag.index-1].as)
        drag.ghost=src.clip.cloneNode(true)
        drag.ghost.classList.add('copyGhost')
        src.lane.appendChild(drag.ghost)
      }
      host.classList.add('dragging')
      ++releaseId
      onDragging?.(true)
    }
    drag.free=e.shiftKey
    drag.alt=e.altKey
    const delta=(dx+ui.scroller.scrollLeft-drag.scroll)/drag.width
    if(drag.operation==='order'){
      const box=ui.scroller.getBoundingClientRect()
      if(e.clientY>box.bottom-18)ui.scroller.scrollTop+=12
      else if(e.clientY<box.top+ui.ruler.offsetHeight+12)ui.scroller.scrollTop-=12
      const dest=insertionIndex(e.clientY)
      insertionLine(dest)
      drag.next=reorder(drag.base,drag.index,dest)
      message(`${t('timeline.track')} `+(drag.next.layers.findIndex(l=>l.as===drag.name)+1)+' · '+drag.name)
      return
    }
    if(drag.cue){
      drag.next=moveCue(drag.base,drag,delta)
      const [a,b]=drag.next[drag.cue.key][drag.cue.index].at
      message(seconds(a*duration)+' – '+seconds(b*duration)+' · '+seconds((b-a)*duration))
    }else if(drag.operation==='beat'){
      drag.next=moveBeat(drag.base,drag,delta)
      const beat=drag.next.beats.find(b=>b.id===drag.beat)
      message((beat.label||beat.id)+' · '+seconds(beat.at*duration))
    }else{
      drag.next=moveClip(drag.base,drag,delta)
      const layer=drag.next.layers[drag.index]
      const [a,b]=spanOf(layer)
      if(drag.ghost)drag.ghost.style.left=pct(a)
      const fade=drag.operation.startsWith('fade')
      message((drag.copy?`${t('timeline.copy')} `:'')+(fade?seconds(layer.envelope[drag.operation]*(b-a)*duration):
        seconds(a*duration)+' – '+seconds(b*duration)+' · '+seconds((b-a)*duration)))
    }
    updateClips(ui,drag.next)
    onPreviewDoc?.(drag.next)
  }
  function finish(e,cancel=false){
    if(!drag||(e&&drag.id!==e.pointerId))return
    const {ui,host}=model
    const op=drag
    drag=null
    if(op.target.hasPointerCapture?.(op.id))op.target.releasePointerCapture(op.id)
    if(!op.before)return
    host.classList.remove('dragging')
    op.ghost?.remove()
    message('')
    if(op.operation==='order')insertionLine(-1)
    const token=releaseId
    const resume=()=>{if(token===releaseId)onDragging?.(false)}
    const changed=!cancel&&op.next&&!sameData(op.before,op.next)
    let result
    try{
      if(changed)result=commit(op.next,op.before,op.copy?op.name:null)
      else if(op.operation!=='order'){
        updateClips(ui,op.before)
        result=onPreviewDoc?.(op.before)
      }
    }finally{
      if(result?.then)result.then(resume,resume)
      else resume()
    }
  }

  function leave(){
    hovered=null
    onHoverLayer?.(null)
  }
  return {
    pointerDown,pointerMove,finish,leave,
    get active(){return !!drag},
    get editing(){return drag&&drag.operation!=='scrub'},
    cancel(){
      if(drag)finish(null,true)
      if(hovered)leave()
    }
  }
}
