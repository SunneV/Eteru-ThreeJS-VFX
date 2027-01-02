import {t} from '../i18n/runtime.js'
import {byId} from '../catalog/collection.js'
import {allKinds,areKindsLoaded,controlsOf,ensureKinds,kindsOf} from '../core/registry.js'
import {defaults,defaultState} from '../api/state.js'
import {looks,lookKeys} from './profiles.js'
import {updateDuration} from './editorSettings.js'

const camera=['viewMode','shot','travel','shake','smoothing','cadence','cameraCadence']
const sceneFields=[...camera,'hz','lod',...lookKeys,'looks','wind','direction','gusts','quality','mood','platform','style']
const kindKeys=allKinds().flatMap(d=>d.controls?.keys??[])
const variantFields=[...kindKeys,'density','rate','turbulence','scale','height','repeat','count',
  'interval','pattern','realm','depth','aperture']
const parameters=['realm','aperture','depth','force','damage','finish','branches','voltage','width',
  'shockRadius','spall','veil','impactX','impactY','interval','count','pattern',...Object.keys(defaults).filter(k=>k!=='main'),'seed']
const resetFields={
  camera:[...camera,'impactBlur','holdMs'],tech:['hz','lod','quality'],
  colors:['colors','leafPalette','auraPalette','roseIce'],wind:['wind','direction','gusts'],
  scene:['mood','platform'],layers:['main','mods']
}

export function panelDefaults(state,panel){
  if(panel==='style')return looks[state.style]
  const initial=defaultState(state.id)
  const fields=panel==='params'
    ? [...kindKeys,'cadence',...(state.shieldMode?['shieldMode','wardShape','wardBreak','repeat','loop']:[]),
       ...parameters,...(controlsOf(state).extraKeys??[]),'clipSeconds']
    : resetFields[panel]
  return Object.fromEntries(fields.filter(k=>k in initial||k==='impactZ'||k==='clipSeconds').map(k=>[k,initial[k]]))
}

export function presetSettings(state,id){
  const next=defaultState(id)
  for(const key of sceneFields)next[key]=state[key]
  return next
}

export function selectionState(state,id,reviewingSpell=false,keepVariant=false){
  const next=presetSettings(state,id)
  if(reviewingSpell)next.repeat=true
  updateDuration(next)
  if(keepVariant){
    if(state.clipSeconds)next.clipSeconds=state.clipSeconds
    for(const key of variantFields){
      if(key in next&&key in state&&(key!=='repeat'||state.loop===next.loop))next[key]=state[key]
    }
  }
  return next
}

// Loading a preset or opening a project supersedes an earlier request.
// Hovering only replaces the pending preview, never an explicit selection.
export function createEditorSelection({read,apply,toast,loading=undefined}){
  let generation=0,preview=null,closed=false,onCancel

  function cancelPreview(){
    if(preview)clearTimeout(preview.timer)
    preview=null
  }
  function cancel(){
    cancelPreview()
    generation++
    const release=onCancel
    onCancel=null
    release?.()
  }
  function begin(cancelPending?){
    cancel()
    onCancel=cancelPending
    const ticket=generation
    return ()=>!closed&&ticket===generation
  }
  function anticipate(id,study=false,source='hover'){
    cancelPreview()
    const rec=byId.get(id)
    if(closed||!rec)return
    const {state,working,currentDoc,combat}=read()
    if(working||currentDoc||combat||state.id===id)return
    const job:{timer?:ReturnType<typeof setTimeout>}={}
    preview=job
    // A single search result can be selected immediately with Enter. Start
    // only the module fetch here. The heavier GPU preview stays debounced.
    const kinds=kindsOf(rec)
    if(source==='search'&&!areKindsLoaded(kinds)){
      ensureKinds(kinds).catch(()=>{ /* The preview and explicit selection can retry. */ })
    }
    job.timer=setTimeout(async()=>{
      if(preview!==job)return
      try{
        await ensureKinds(kinds)
        if(preview!==job)return
        const current=read()
        if(!current.working&&!current.currentDoc&&!current.combat&&!current.actorsEnabled)
          current.stage?.preparePreview?.(selectionState(current.state,id,study))
      }catch{ /* A real selection retries and surfaces the loading error. */ }
      finally{if(preview===job)preview=null}
    },80)
  }
  function selectEffect(id,keepVariant=false,fromRail=false,reviewingSpell=false){
    if(closed)return
    const rec=byId.get(id)
    if(!rec)return
    let close
    const current=begin(()=>close?.())
    const needed=[...kindsOf(rec),'classic']
    if(areKindsLoaded(needed)){apply(id,keepVariant,fromRail,reviewingSpell);return}
    if(loading)close=loading(rec)
    else toast(`${t('navigation.loading')} `+rec.kind+'…')
    ensureKinds(needed).then(()=>{
      if(!current())return
      apply(id,keepVariant,fromRail,reviewingSpell)
      if(!read().stage?.cold)close?.()
    }).catch(error=>{
      close?.()
      if(current())toast(`${t('navigation.failedToLoadEffect')} `+error.message)
    })
  }
  function dispose(){
    closed=true
    cancel()
  }
  return {begin,cancel,anticipate,selectEffect,dispose}
}

// Preserve only the requested variant controls when changing presets.
// Explicit catalog selection and rail navigation keep different panel rules.
export function createPresetActivator({session,clock,timeline,preview,actors,navigation,view,review,dialogs,changes}){
  return function applySelected(id,keepVariant=false,fromRail=false,reviewingSpell=false){
    actors.endPractice()
    navigation.sessions.resumeEffect(true)
    const {state,stage}=session
    const lastMode=preview.mode
    session.currentDoc=null
    timeline.clear()
    if(id!==state.id){
      preview.resetFor(byId.get(id))
      stage.setPreviewActor?.('off')
    }
    const next=selectionState(state,id,reviewingSpell,keepVariant)
    session.soloContext=null
    dialogs.closeModal()
    clock.time=0
    clock.playing=next.shieldMode!=='still'
    session.settings.remember(id)
    if(session.panel==='params'&&state.kind!==next.kind&&innerWidth<720&&!keepVariant)session.panel=''
    if(!fromRail&&session.panel!=='info'&&(controlsOf(next).panel||next.shieldMode||keepVariant))session.panel='params'
    changes.edit(next)
    stage.invalidate()
    if(preview.enabled||lastMode!==preview.mode)actors.applyPreviewMode()
    view.refreshDrawers()
    if(reviewingSpell)review.open(id)
  }
}
