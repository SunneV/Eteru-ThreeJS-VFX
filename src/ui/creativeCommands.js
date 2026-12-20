import {colorCommand} from './creativeColorActions.js'
import {layerCommand} from './creativeLayerActions.js'
import {cueEdit} from './trackEdits.js'
import {compositionShot} from '../engine/impactMotion.js'
import {addMarker,addCue} from './creativeCues.js'
import {mergeTracks,splitTrack} from '../core/creativeGroups.js'

const cueActions=new Set(['addBeat','delBeat','feelCue','seekCue','muteCue','dupCue','delCue'])

export function createCreativeCommands({selectedTracks,selectLayer,getTime,getState,
  onCommitDoc,onSeek,notify,render,gizmos,find}){
  async function groupAction(doc,layer,action,arg){
    if(!layer)return
    if(action==='split'&&(layer.motion||layer.array||layer.envelope)&&
      !confirm('Split into individual tracks? Child settings are kept. Group motion, copies and fades will be removed.'))return
    const names=selectedTracks.size>1?selectedTracks:new Set(doc.layers.filter(l=>arg==='all'||l.group===layer.group).map(l=>l.as))
    const result=action==='split'?splitTrack(doc,layer.as):mergeTracks(doc,names)
    if(!result){notify?.('Select two or more tracks, up to 64 per composition.');return}
    selectedTracks.clear()
    selectLayer(result.select)
    await onCommitDoc?.(result.doc,doc)
  }

  async function cueAction(doc,action,arg,index){
    if(action==='seekCue'){
      const [a,b]=doc[arg][+index].at
      onSeek(doc.duration*(a+b)/2)
      return
    }
    if(action==='addBeat'){
      const next={...doc,beats:doc.beats?.slice()??[]}
      const marker=addMarker(next,getTime()/next.duration)
      if(!marker){notify?.('Maximum 32 markers reached');return}
      await onCommitDoc(next,doc)
      find('[data-cr-field="beat:'+marker.id+':label"]')?.select()
      return
    }
    if(action==='delBeat'){
      const layers=doc.layers.map(layer=>{
        if(layer.beatAnchor!==arg)return layer
        const next={...layer}
        delete next.beatAnchor
        return next
      })
      await onCommitDoc({...doc,beats:doc.beats.filter(b=>b.id!==arg),layers},doc)
      return
    }
    if(action==='feelCue'){
      const key=arg==='hitstop'?'timeWarp':'postFx'
      const next={...doc,[key]:doc[key]?.slice()??[]}
      const at=doc.cameraTrack||doc.beats?.some(b=>b.id==='impact')?compositionShot(doc).at:getTime()/doc.duration
      const cue=addCue(next,arg,at)
      if(!cue){notify?.('Maximum 32 clips of this type reached');return}
      await onCommitDoc(next,doc)
      const id=cue.key+':'+cue.index
      find('[data-cr="seekCue:'+id+'"]')?.closest('.crCueRow').scrollIntoView({block:'nearest'})
      document.querySelector('[data-row-id="cue:'+id+'"] .nleClip')?.scrollIntoView({block:'nearest',inline:'nearest'})
      return
    }
    const next=cueEdit(doc,{key:arg,index:+index},action.slice(0,-3))
    if(next)await onCommitDoc(next,doc)
    else notify?.('Maximum 32 clips of this type reached')
  }

  return async function edit(doc,layer,act,arg,arg2){
    if(act==='merge'||act==='split')return groupAction(doc,layer,act,arg)
    if(cueActions.has(act))return cueAction(doc,act,arg,arg2)
    if(act==='rerollSeed'){
      const seed=Math.floor(Math.random()*900000)+1000
      const layers=doc.layers.map((item,i)=>item.effect?
        {...item,effect:{...item.effect,seed:(seed+i*137)>>>0}}:item)
      await onCommitDoc?.({...doc,seed,layers},doc)
      render()
      return
    }

    const mood=act==='matchStage'?(getState?.()?.mood||'night'):undefined
    const next=colorCommand(doc,act,arg,mood)??layerCommand(doc,layer,act,arg,arg2)
    if(!next){
      if(act==='dupLayer'&&layer)notify?.('Maximum 64 layers reached')
      return
    }
    if(act==='dupLayer'){
      selectedTracks.clear()
      selectLayer(next.layers[doc.layers.indexOf(layer)+1].as)
    }
    if(act==='delLayer')selectLayer(next.layers[Math.max(0,doc.layers.indexOf(layer)-1)]?.as??null)
    if(act==='motionPreset'||act==='motionMode'&&arg!=='static')gizmos?.setTool('path')
    await onCommitDoc?.(next,doc)
    if(act!=='groupSolo'&&act!=='copyEdges')render()
    if(act==='matchStage')notify?.(`Matched Smart Color contrast to "${mood}" stage lighting`)
  }
}
