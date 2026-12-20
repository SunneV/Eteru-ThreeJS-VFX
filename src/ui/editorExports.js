import {delivery} from './delivery.js'
import {exportMenu} from './exportMenu.js'
import {slug} from '../core/slug.js'
import {contacts} from '../engine/events/index.js'
import {names,timecode} from '../i18n/lang.js'
import {styles as modes} from '../api/state.js'
import {applyLook} from './profiles.js'
import {collectDocKinds} from './editorDocument.js'
import {saveProject,saveDocument,saveFrame,saveModule,saveSheet,saveOffline,recordClip} from '../export/mediaFiles.js'

export function activeCapture({combat,currentDoc},positionInCycle){
  if(combat)return combat.capture
  if(!currentDoc)return null
  const name=currentDoc.raw.name||'Composition'
  return {name,slug:slug(name).slice(0,70)||'document',time:positionInCycle()}
}
export function createEditorExports({read,dialog,btn,icon,esc,showModal,closeModal,sound,timeline,
  positionInCycle,syncHud,toast,setWorking,setPlayback,resetClock}){
  const media=delivery({btn,icon,esc,showModal,dialog})
  function exporting(){
    const snapshot=read()
    const {state,combat,creativeMode,currentDoc,modal,canvas,stage}=snapshot
    const capture=activeCapture(snapshot,positionInCycle),s=combat?.state??state
    const mode=combat?'combat':(creativeMode||currentDoc?.resolved?.level==='composition')?'creative':currentDoc?'document':'preset'
    const back=modal==='delivery'?media.format:null
    const canRecord=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported?.('video/webm')&&!!canvas.captureStream
    showModal('exports','Export','download',exportMenu({
      btn,esc,mode,name:capture?.name??('#'+state.id+' · '+names(state)[0]),
      time:capture?.time??positionInCycle(),selection:timeline.selection,duration:s.duration/(s.energy*s.rate),
      canRecord,audio:!capture&&sound.enabled&&contacts(state).length,flat:stage.flat
    }))
    dialog.querySelector('[data-act="save:'+(back||'gif')+'"]')?.focus()
  }
  async function exportFile(k){
    const snapshot=read()
    if(snapshot.working||snapshot.disposed)return
    const {state,combat,currentDoc,stage,canvas,time,speed,playing}=snapshot
    const capture=activeCapture(snapshot,positionInCycle)
    if(k==='ports'||k==='gif'){
      media.setup(k,combat?.state??state,timeline.selection,stage.flat,capture,currentDoc)
      return
    }
    setWorking(true)
    try{
      dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
      const update=msg=>{if(!read().disposed)dialog.querySelector('#modalName').textContent=msg}
      update('Preparing file…')
      if(k==='json'){
        if(currentDoc)saveDocument(currentDoc.raw,capture.slug)
        else saveProject(state)
      }
      if(k==='js'){
        if(currentDoc?.resolved)await saveModule(state,currentDoc.resolved,[...collectDocKinds(currentDoc.resolved)])
        else await saveModule(state)
      }
      if(k==='atelier'){
        const {saveAtelierBevy}=await import('../export/files.js')
        if(!read().disposed)saveAtelierBevy(state,currentDoc?.resolved??currentDoc?.raw??null)
      }
      if(k==='offline')await saveOffline(state,currentDoc?.raw??null)
      if(k==='png'||k==='alpha')await saveFrame(state,stage,capture?.time??positionInCycle(),k==='alpha',capture)
      if(k==='sheet'){setPlayback({playing:false,time,speed});await saveSheet(state,stage,time,update)}
      if(k==='clip'){
        setPlayback({time:0,speed:1,playing:true})
        resetClock()
        stage.draw(0,0,true)
        await recordClip(state,canvas,update,sound)
      }
      if(!read().disposed){setWorking(false);closeModal();toast('File ready to download')}
    }catch(err){
      if(!read().disposed){console.error(err);setWorking(false);exporting();toast('Export failed. '+err.message)}
    }finally{
      setWorking(false)
      if(!read().disposed){
        setPlayback({playing,time,speed})
        resetClock()
        stage.invalidate()
        if(!combat)syncHud()
      }
    }
  }
  async function bake(){
    const {combat,state,stage}=read()
    setWorking(true)
    try{
      const saved=await media.bake(combat?.state??state,stage)
      if(read().disposed)return
      setWorking(false)
      closeModal()
      resetClock()
      toast(saved?'Export ready':'Export cancelled')
    }catch(error){
      if(read().disposed)return
      setWorking(false)
      console.error(error)
      closeModal()
      toast(error?.message?'Export error · '+error.message:'Export failed')
    }
  }

  async function compare(lodOnly,span){
    const {state:initial,time}=read()
    const modesList=lodOnly?['0','1','2','3']:Object.keys(modes)
    const at=time>=span&&!initial.repeat?span*.42:time
    const content=modesList.map((k,i)=>btn((lodOnly?'applyLod:':'applyStyle:')+k,'<span class="still" id="still'+i+'"></span><b>'+(lodOnly?'LOD '+k:modes[k][0])+'</b>',lodOnly?'LOD '+k:modes[k][0],'comparison')).join('')
    showModal('compare',lodOnly?'LOD comparison':'Style comparison','layers','<div class="fourViews">'+content+'</div><p class="small">Frame '+timecode(at%span)+' · Choose a version to apply it.</p>')
    const host=dialog.querySelector('.fourViews')
    for(const [i,k] of modesList.entries()){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const {state,stage,disposed}=read()
      if(disposed||!host?.isConnected)return
      const settings=lodOnly?{...state,lod:k}:{...state,...applyLook(state,k)}
      try{
        stage.configure(settings)
        const frame=stage.capture(at,540,332,false)
        host.querySelector('#still'+i).append(frame)
      }finally{
        stage.configure(state)
        stage.invalidate()
      }
    }
  }

  return {compare,exporting,exportFile,bake,saveSource:()=>saveOffline(read().state),cancel:media.cancel,dispose:media.dispose}
}
