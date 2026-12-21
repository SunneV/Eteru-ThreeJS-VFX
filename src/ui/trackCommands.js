import {t} from '../i18n/runtime.js'
import {duplicateTrack as duplicate} from '../core/creativeGroups.js'
import {clamp,cueEdit,layerLimit,moveClip,moveCue,reorder} from './trackEdits.js'
import {pct,seconds} from './trackView.js'

const layerType='application/x-eteru-layer'
const cueKeys=new Set(['ArrowLeft','ArrowRight','Delete'])
const layerKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])

// Commands read the current editor state only when the event is dispatched.
export function createTrackCommands(model,gesture){
  const {findRow,composition,select,commit,onSeek,onToggleStateLayer,onAddLayer,onDropLayer,
    fraction,insertionIndex,insertionLine,message}=model
  function click(e){
    const {doc,duration,highlighted}=model
    const button=e.target.closest('[data-nle]')
    if(!button||gesture.active)return
    const code=button.dataset.nle
    const action=code.split(':',1)[0]
    if(action==='addLayer'){onAddLayer?.();return}
    if(action==='seek'){onSeek?.(Number(code.slice(5))*duration);return}
    // Row IDs contain a colon themselves. Read them from the matching row,
    // leaving the action's numeric suffix unambiguous.
    const row=findRow(button)
    if(!row)return
    if(row.cue&&composition()){
      if(action==='clip'){onSeek?.((row.at[0]+row.at[1])*.5*duration);return}
      const next=cueEdit(doc,row.cue,action)
      if(next)commit(next,doc)
      return
    }
    const name=row.targetName
    if(action==='select'||action==='clip'||action==='order'){
      if(row.editable&&composition()){select(name);return}
      const clip=row.clips[Number(code.slice(code.lastIndexOf(':')+1))]
      if(clip)onSeek?.(clip.start*duration)
      return
    }
    if(!doc){
      if(action==='mute')onToggleStateLayer?.(name,row.trackType==='mod')
      return
    }
    const items=composition()?doc.layers:doc.actors
    const index=items?.findIndex(l=>l.as===name)??-1
    if(index<0)return
    if(action==='dup'){
      const next=duplicate(doc,index)
      if(next)commit(next,doc,next.layers[index+1].as)
      return
    }
    const list=items.slice()
    const next={...doc,[composition()?'layers':'actors']:list}
    const layer=list[index]={...items[index]}
    let focus
    if(action==='del'){
      if(index===0&&list[1]?.mod)return
      list.splice(index,1)
      if(name===highlighted)focus=list[Math.max(0,index-1)]?.as
    }else if(action==='lock')layer.colorRole=layer.colorRole==='locked'?'auto':'locked'
    else if(action==='mute'||action==='solo')layer[action]=!layer[action]
    else return
    commit(next,doc,focus)
  }
  function keydown(e){
    if(gesture.active&&e.key==='Escape'){e.preventDefault();e.stopPropagation();gesture.finish(null,true);return}
    if(gesture.active||!composition())return
    const {doc,duration}=model
    const row=findRow(e.target)
    if(row?.cue&&e.target.closest('.nleClip')&&cueKeys.has(e.key)){
      e.preventDefault();e.stopPropagation()
      if(e.key==='Delete'){
        const next=cueEdit(doc,row.cue,'del')
        if(next)commit(next,doc)
      }else commit(moveCue(doc,{operation:'move',cue:row.cue,free:true,duration},(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.1:.01)/duration),doc)
      return
    }
    if(!row?.editable||!e.target.closest('.nleGrip,.nleRowSelect,.nleClip'))return
    const i=doc.layers.findIndex(l=>l.as===row.targetName)
    if(i<0||!layerKeys.has(e.key))return
    e.preventDefault();e.stopPropagation()
    select(row.targetName)
    const vertical=e.key==='ArrowUp'||e.key==='ArrowDown'
    const sign=e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1
    const next=vertical?reorder(doc,i,clamp(i+(sign>0?2:-1),0,doc.layers.length)):
      moveClip(doc,{index:i,operation:'move',free:true,duration},sign*(e.shiftKey?.1:.01)/duration)
    if(next!==doc)commit(next,doc)
  }
  function clearDrop(){
    const {host}=model
    if(!host.classList.contains('receiving'))return
    host.classList.remove('receiving')
    if(composition())insertionLine(-1)
    message('')
  }
  function externalDrag(e){
    const {doc,host,ui,duration}=model
    if(!composition()||!onDropLayer||gesture.active||doc.layers.length>=layerLimit||
      !Array.from(e.dataTransfer?.types??[]).includes(layerType))return
    e.preventDefault()
    const at=fraction(e.clientX),index=insertionIndex(e.clientY)
    if(e.type==='dragover'){
      e.dataTransfer.dropEffect='copy'
      host.classList.add('receiving')
      ui.canvas.style.setProperty('--drop',pct(at))
      insertionLine(index)
      message(`${t('timeline.insert')} `+seconds(at*duration))
      return
    }
    clearDrop()
    let data
    try{data=JSON.parse(e.dataTransfer.getData(layerType))}catch{return}
    if(typeof data?.blockId==='string'&&data.blockId)onDropLayer({blockId:data.blockId},at,index)
    else if(typeof data?.partId==='string'&&data.partId)onDropLayer({partId:data.partId},at,index)
    else if(Number.isSafeInteger(data?.presetId))onDropLayer({presetId:data.presetId},at,index)
  }
  return {click,keydown,externalDrag,clearDrop}
}
