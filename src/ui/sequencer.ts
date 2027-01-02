import {lang} from '../i18n/runtime.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {listeners} from '../engine/listeners.js'
import {createTrackGestures} from './trackGestures.js'
import {createTrackCommands} from './trackCommands.js'
import {sameData} from './editorData.js'
import {buildTrackRows,docFromState} from './trackRows.js'
import {clamp} from './trackEdits.js'
import {pct,patchTracks,renderTracks,ticks} from './trackView.js'

export {buildTrackRows} from './trackRows.js'

export function createSequencer({
  onSeek,onMutateDoc,onPreviewDoc,onToggleStateLayer,onSelectLayer,onHoverLayer,
  onAddLayer,onDropLayer,onDragging,getSelectedLayer
}:import('../core/editorPorts.js').EditorPorts={}){
  const {on,dispose:clear}=listeners()
  let host,ui,doc,sourceKey
  let rows=[],duration=4,playhead=0,zoom=1,selected=null,highlighted=null
  const composition=()=>doc?.level==='composition'
  const findRow=target=>{
    const row=target.closest('[data-row-id]')
    return row?ui?.byId.get(row.dataset.rowId):undefined
  }
  const fraction=x=>{
    const rect=ui.canvas.getBoundingClientRect()
    return clamp((x-rect.left)/Math.max(1,rect.width),0,1)
  }

  function paintSelection(reveal=false){
    if(!ui)return
    const name=composition()?(getSelectedLayer?.()??selected):null
    if(highlighted===name)return
    highlighted=name
    for(const [as,row] of ui.byName){
      const on=name===as
      if(row.selected===on)continue
      row.selected=on
      row.head.classList.toggle('selected',on)
      row.lane.classList.toggle('selected',on)
      row.select?.setAttribute('aria-pressed',String(on))
      row.clip?.setAttribute('aria-pressed',String(on))
      if(!on||!reveal||!ui.scroller.clientHeight)continue
      const top=row.lane.offsetTop-ui.ruler.offsetHeight
      const bottom=row.lane.offsetTop+row.lane.offsetHeight
      if(top<ui.scroller.scrollTop)ui.scroller.scrollTop=top
      else if(bottom>ui.scroller.scrollTop+ui.scroller.clientHeight)ui.scroller.scrollTop=bottom-ui.scroller.clientHeight
    }
  }
  function select(name){
    if(!name||!composition())return
    if((getSelectedLayer?.()??selected)!==name)onSelectLayer?.(name)
    selected=name
    paintSelection()
  }

  function rebuild(){
    ui=renderTracks(host,ui,{rows,doc,duration,onAddLayer,zoom,playhead})
    const changed=highlighted!==(getSelectedLayer?.()??selected)
    highlighted=undefined
    paintSelection(changed)
  }

  // Selection and time are separate from the model. During a gesture the
  // captured host and every handle must survive updates from the 3D preview.
  function setData({doc:source=null,schedule=null,state=null,duration:span,revision}:import('../core/editorPorts.js').TrackData={}){
    if(gesture.editing)return
    doc=source?.raw
    duration=Math.max(.0001,span||schedule?.duration||source?.resolved?.duration||doc?.duration||state?.duration||4)
    // An installed editor document is immutable for track purposes. External
    // callers may instead mutate their objects and omit the revision.
    if(ui&&revision!==undefined&&sourceKey?.lang===lang&&sourceKey.revision===revision&&sourceKey.schedule===schedule&&sourceKey.duration===duration){
      paintSelection(true)
      return
    }
    const list=buildTrackRows(source?.resolved??doc??docFromState(state),schedule,SCENE_BY_ID[source?.sceneId])
    const previous=sourceKey
    sourceKey={lang,duration,revision,schedule,level:doc?.level,beats:doc?.beats?.map(b=>({...b}))}
    if(ui&&previous?.lang===lang&&previous.duration===duration&&previous.level===doc?.level&&sameData(previous.beats,doc?.beats)
      &&patchTracks(host,ui,{rows,list,doc,duration})){
      rows=list
      const changed=highlighted!==(getSelectedLayer?.()??selected)
      highlighted=undefined
      paintSelection(changed)
      return
    }
    rows=list
    if(host)rebuild()
  }

  function sync(secondsNow,total,viewZoom=1,_revision?:number){
    playhead=clamp(secondsNow/Math.max(.0001,total||duration),0,1)
    if(!ui||host.hidden)return
    if(zoom!==viewZoom){
      zoom=viewZoom
      ui.canvas.style.width=zoom*100+'%'
      ui.scroller.scrollLeft=Math.max(0,(zoom*playhead-.35)*ui.scroller.clientWidth)
    }
    ticks(ui,duration)
    paintSelection(true)
    if(ui.drawn!==playhead){ui.line.style.left=pct(playhead);ui.drawn=playhead}
    for(const event of ui.events){
      const lit=Math.abs(playhead-event.at)*duration<.14
      if(lit!==event.lit){event.el.classList.toggle('firing',lit);event.lit=lit}
    }
  }

  function message(text){
    ui.feedback.hidden=!text
    ui.feedback.textContent=text
  }
  function insertionIndex(y){
    let index=0
    for(const row of ui.byName.values()){
      const box=row.head.getBoundingClientRect()
      if(y<box.top+box.height/2)break
      index++
    }
    return index
  }
  function insertionLine(index){
    const len=doc.layers.length
    doc.layers.forEach((layer,i)=>{
      const row=ui.byName.get(layer.as)
      if(!row)return
      for(const node of [row.head,row.lane]){
        node.classList.toggle('insertBefore',index===i)
        node.classList.toggle('insertAfter',index===len&&i===len-1)
      }
    })
  }
  function commit(next,before,focus){
    const result=onMutateDoc?.(next,before)
    if(!focus)return result
    if(result&&typeof result==='object'&&result.then)return result.then(()=>select(focus))
    select(focus)
  }

  const model={
    findRow,composition,select,commit,onSeek,onAddLayer,onDropLayer,onToggleStateLayer,
    onHoverLayer,onDragging,onPreviewDoc,fraction,insertionIndex,insertionLine,message,
    get doc(){return doc},
    get revision(){return sourceKey?.revision},
    get host(){return host},
    get ui(){return ui},
    get duration(){return duration},
    get playhead(){return playhead},
    get highlighted(){return highlighted}
  }
  const gesture=createTrackGestures(model)
  const {pointerDown,pointerMove,finish,leave}=gesture
  const {click,keydown,externalDrag,clearDrop}=createTrackCommands(model,gesture)
  function mount(container){
    if(host===container)return
    gesture.cancel()
    clear()
    if(ui)ui.headers.onscroll=ui.scroller.onscroll=null
    if(host?.classList.contains('receiving'))clearDrop()
    host=container
    ui=null
    if(!host)return
    on(host,'pointerdown',pointerDown)
    on(host,'pointermove',pointerMove)
    on(host,'pointerup',e=>finish(e))
    for(const type of ['pointercancel','lostpointercapture'])on(host,type,e=>finish(e,true))
    on(host,'pointerleave',leave)
    on(host,'click',click)
    on(host,'dblclick',e=>{
      const row=findRow(e.target)
      if(row?.editable&&composition()&&e.target.closest('.nleClip'))onSeek?.(row.at[0]*duration)
    })
    on(host,'keydown',keydown)
    on(host,'dragover',externalDrag)
    on(host,'drop',externalDrag)
    on(host,'dragleave',e=>{if(!e.relatedTarget||!host.contains(e.relatedTarget))clearDrop()})
    if(sourceKey)rebuild()
  }
  function dispose(){
    mount(null)
    doc=sourceKey=null
    rows=[]
    selected=highlighted=null
  }
  return {mount,setData,dispose,render:()=>paintSelection(true),sync,get rows(){return rows}}
}
