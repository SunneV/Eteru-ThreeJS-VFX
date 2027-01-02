import {delivery} from './delivery.js'
import {exportMenu,localizeExportMenu,setExportLabel,setExportTitle} from './exportMenu.js'
import {deliveryMessage} from './deliveryErrors.js'
import {label,onLanguageChange,t} from '../i18n/runtime.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {sceneLabel} from './sceneText.js'
import {slug} from '../core/slug.js'
import {contacts} from '../engine/events/index.js'
import {names,timecode} from '../i18n/lang.js'
import {styles as modes} from '../api/state.js'
import {applyLook} from './profiles.js'
import {collectDocKinds} from './editorDocument.js'
import {saveProject,saveDocument,saveFrame,saveModule,saveSheet,saveOffline,recordClip} from '../export/mediaFiles.js'

export function activeCapture<Capture=never>({combat,currentDoc}:{combat?:{capture:Capture},currentDoc?:{raw:{name?:string}}},positionInCycle:()=>number){
  if(combat)return combat.capture
  if(!currentDoc)return null
  const name=currentDoc.raw.name||'Composition'
  return {name,slug:slug(name).slice(0,70)||'document',time:positionInCycle()}
}
function compareLabels({lodOnly,modesList,frame}){
  return {
    title:lodOnly?t('delivery.lodCompare'):t('delivery.styleCompare'),
    hint:t('delivery.compareHint',{time:timecode(frame)}),
    styles:modesList.map(key=>lodOnly?'LOD '+key:label('editorTerms',modes[key][0]))
  }
}

export function createEditorExports({read,dialog,btn,icon,esc,showModal,closeModal,sound,timeline,
  positionInCycle,syncHud,toast,setWorking,setPlayback,resetClock}){
  function captureName(capture,doc){
    if(!doc)return read().combat?.capture?.name??capture.name
    if(!doc.raw.name)return label('editorTerms','Composition')
    const scene=SCENE_BY_ID[doc.sceneId]
    return scene?.name===doc.raw.name?sceneLabel(scene,doc.raw.name):doc.raw.name
  }
  const media=delivery({btn,icon,esc,showModal,dialog,captureName})
  let menu,comparison,progress
  const unsubscribe=onLanguageChange(()=>{
    if(menu&&dialog.querySelector('.outGroups')){
      const {state,combat,currentDoc}=read()
      if(combat||currentDoc)menu.name=captureName(combat?.capture,currentDoc)
      else menu.name='#'+state.id+' · '+names(state)[0]
      localizeExportMenu(dialog,menu)
      setExportTitle(dialog,progress?t(progress.key,progress.args):t('common.export'))
    }
    if(comparison&&dialog.querySelector('.fourViews')){
      const labels=compareLabels(comparison)
      setExportTitle(dialog,labels.title)
      dialog.querySelector('.fourViews + .small').textContent=labels.hint
      dialog.querySelectorAll('.comparison').forEach((button,i)=>setExportLabel(button,'b',labels.styles[i]))
    }
  })
  function dispose(){
    unsubscribe()
    media.dispose()
    menu=comparison=progress=null
  }
  function exporting(){
    const snapshot=read()
    const {state,combat,creativeMode,currentDoc,modal,canvas,stage}=snapshot
    const capture=activeCapture(snapshot,positionInCycle),s=combat?.state??state
    const mode=combat?'combat':(creativeMode||currentDoc?.resolved?.level==='composition')?'creative':currentDoc?'document':'preset'
    const back=modal==='delivery'?media.format:null
    const canRecord=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported?.('video/webm')&&!!canvas.captureStream
    progress=null
    menu={
      btn,esc,mode,name:capture?captureName(capture,currentDoc):'#'+state.id+' · '+names(state)[0],
      time:capture?.time??positionInCycle(),selection:timeline.selection,duration:s.duration/(s.energy*s.rate),
      canRecord,audio:sound.enabled&&(capture?!!currentDoc?.resolved.sound:contacts(state).length),flat:stage.flat
    }
    showModal('exports',t('common.export'),'download',exportMenu(menu))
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
      const update=(_text?,args?)=>{
        if(read().disposed)return
        const key=!args?'delivery.prepare':k==='sheet'?'delivery.sheetFrame':'delivery.recording'
        progress={key,args}
        setExportTitle(dialog,t(key,args))
      }
      update()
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
        await recordClip(state,canvas,update,sound,currentDoc?.resolved.sound)
      }
      if(!read().disposed){setWorking(false);closeModal();toast(t('delivery.download'))}
    }catch(err){
      if(!read().disposed){console.error(err);setWorking(false);exporting();toast(err?.message?t('delivery.failedWithReason',{message:deliveryMessage(err.message)}):t('delivery.failed'))}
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
      toast(saved?t('delivery.ready'):t('delivery.cancelled'))
    }catch(error){
      if(read().disposed)return
      setWorking(false)
      console.error(error)
      closeModal()
      toast(error?.message?t('delivery.error',{message:deliveryMessage(error.message)}):t('delivery.failed'))
    }
  }

  async function compare(lodOnly,span){
    const {state:initial,time}=read()
    const modesList=lodOnly?['0','1','2','3']:Object.keys(modes)
    const at=time>=span&&!initial.repeat?span*.42:time
    comparison={lodOnly,modesList,frame:at%span}
    const labels=compareLabels(comparison)
    const content=modesList.map((key,i)=>btn((lodOnly?'applyLod:':'applyStyle:')+key,
      '<span class="still" id="still'+i+'"></span><b>'+esc(labels.styles[i])+'</b>',labels.styles[i],'comparison')).join('')
    showModal('compare',labels.title,'layers','<div class="fourViews">'+content+'</div><p class="small">'+esc(labels.hint)+'</p>')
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

  return {compare,exporting,exportFile,bake,saveSource:()=>saveOffline(read().state),cancel:media.cancel,dispose}
}
