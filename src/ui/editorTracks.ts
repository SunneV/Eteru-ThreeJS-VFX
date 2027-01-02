import {compositionShot} from '../engine/impactMotion.js'
import {escapeHtml} from './dom.js'
import {btn} from './editorButtons.js'
import {createSequencer} from './sequencer.js'
import {createTimeline} from './timeline.js'

// The timeline is constructed before Studio mounts. Event handlers read the
// installed controllers when a gesture begins, never a document snapshot.
export function createEditorTracks({hud,session,clock,getStudio,getDocuments,seek,handle,edit,syncHud,notify}){
  function selectLayer(as){
    if(!as||!session.creativeMode||session.disposed)return
    getStudio().creativeStudio.selectLayer(as)
    sequencer.render()
    const layer=session.currentDoc?.raw.layers?.find(l=>l.as===as)
    if(!layer||clock.playing)return
    const [a,b]=layer.at??[0,1],span=clock.lengthOf()
    const current=clock.positionInCycle(span)/span
    if(current<=a||current>=b)seek(span*(a+(b-a)*.4))
  }
  const sequencer=createSequencer({
    onSeek:seek,
    onPreviewDoc:draft=>getDocuments().previewCreativeDoc(draft),
    onMutateDoc(next,before){
      const documents=getDocuments()
      return session.creativeMode?documents.commitCreativeDoc(next,before):documents.editDocument(next)
    },
    onToggleStateLayer:(name,isMod)=>handle(isMod?'remove:'+name:'main'),
    onSelectLayer:selectLayer,
    onDragging:value=>getDocuments().onDragging(value),
    onDropLayer:(payload,fraction,index)=>getStudio().creativeStudio.dropLayer(payload,fraction,index),
    onHoverLayer:as=>getStudio()?.creativeGizmos?.setHoveredLayer(as),
    onAddLayer:()=>getStudio()?.creativeStudio?.openShelf(true),
    getSelectedLayer:()=>getStudio()?.creativeStudio?.selectedLayer
  })
  const timeline=createTimeline({
    // The built-in sequencer owns its horizontal scroll and follows zoom.
    hud,btn,esc:escapeHtml,notify,sequencer,syncLaneScroll:false,
    state:()=>session.combat?.state??session.state,
    seek:at=>session.combat?session.combat.seek(at):seek(at),
    change(patch){
      const {creativeMode,currentDoc,combat,stage}=session
      if(creativeMode&&currentDoc?.raw?.level==='composition'){
        const next={...currentDoc.raw}
        if('clipSeconds' in patch)next.duration=patch.clipSeconds??next.duration
        else if('viewMode' in patch){handle('view:cinema');return}
        else next.cameraTrack={...compositionShot(next),...patch}
        getDocuments().commitCreativeDoc(next)
        return
      }
      if(combat||currentDoc)return
      edit(patch)
      stage.invalidate()
    },
    retime(phaseTiming,at){
      timeline.clear()
      clock.time=at
      clock.playing=false
      edit({phaseTiming})
      session.stage.invalidate()
    },
    play(at){
      if(session.combat){session.combat.seek(at,true);return}
      clock.time=at
      clock.now=0
      clock.playing=true
      session.stage.invalidate()
      syncHud()
    }
  })
  return {timeline,sequencer,selectLayer}
}
