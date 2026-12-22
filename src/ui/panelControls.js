import {t} from '../i18n/runtime.js'
import {controlsOf} from '../core/registry.js'
import {help,licenses} from './about.js'
import {btn} from './editorButtons.js'
import {panelDefaults} from './editorPresets.js'
import {icon} from './icons.js'
import {registerSections} from './inspector.js'
import {bindPanels} from './panels.js'
import {names} from '../i18n/lang.js'
import {applyLook} from './profiles.js'
import {roseSelection,variationLink} from './variation.js'

export function createPanelControls({session,clock,dialogs,view,rail,media,edit,undo,toast}){
  const $=selector=>document.querySelector(selector)
  const hud=$('#hud'),editor=$('#editor'),recover=$('#recover')
  const unregister=registerSections(editor)
  const raise=bindPanels($('#panels'))
  const {closeModal,showModal}=dialogs

  function closePanel(){
    session.panel=''
    view.renderPanel()
  }
  function toggleHUD(){
    hud.hidden=!hud.hidden
    recover.hidden=!hud.hidden
    document.body.classList.toggle('noHud',hud.hidden)
    dialogs.closePop()
    closePanel()
  }
  function fullscreenChanged(){
    $('#full').innerHTML=icon(document.fullscreenElement?'exit':'full')
  }
  function raiseRail(){
    if(innerWidth<1050)closePanel()
    raise($('#rail'))
  }
  function copy(text,label,done){
    const fallback=()=>{if(!session.disposed)window.prompt(label,text)}
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast(done),fallback)
    else fallback()
  }
  function restartWith(patch){
    clock.time=0
    clock.playing=true
    edit(patch)
  }

  const actions={
    linkTheme(){
      session.settings.toggleTheme()
      view.renderHud()
      view.renderPanel()
    },
    clearPool(){session.stage.clearCache?.();view.stats();toast(t('navigation.previewCacheCleared'))},
    hz({key}){edit({hz:Number(key)})},
    compare(){media.compare(false,clock.lengthOf())},
    compareLOD(){media.compare(true,clock.lengthOf())},
    applyStyle({key}){closeModal();edit(applyLook(session.state,key))},
    applyLod({key}){closeModal();edit({lod:key})},
    help(){help(showModal,btn)},
    licenses(){licenses(showModal)},
    full(){dialogs.fullscreen()},
    close(){closeModal()},
    panel({key}){
      session.panel=session.panel===key?'':key
      if(session.panel&&innerWidth<1050&&rail.visible)rail.toggle()
      view.renderPanel()
      if(session.panel)raise(editor)
    },
    closePanel,
    resetPanel(){
      const {state,panel}=session
      if(panel==='params'&&state.shieldMode){
        clock.playing=!!controlsOf(state).shieldModes
        clock.time=0
      }
      edit(panelDefaults(state,panel))
    },
    undo(){undo()},
    redo(){undo(true)},
    set({key,value}){
      const {state}=session
      if(key==='style'){
        if(value!==state.style)edit(applyLook(state,value))
      }else if(key==='shot')edit({shot:value,viewMode:value==='fixed'?'normal':'cinema'})
      else edit({[key]:value})
    },
    'roseTheme rosePart roseFlame'({name,key,value}){
      const patch=roseSelection(session.state,name,key,value)
      if(patch)restartWith(patch)
    },
    variationLink(){
      copy(variationLink(session.state,location.href),t('controls.copyVariationLink'),t('navigation.variationLinkCopied'))
    },
    copyName(){
      copy(names(session.state)[0],t('navigation.copyName'),t('navigation.nameCopied'))
    },
    seed(){restartWith({seed:crypto.getRandomValues(new Uint32Array(1))[0]})},
    air({key}){edit({wind:+key})},
    platform(){edit({platform:!session.state.platform})},
    main(){
      if(session.state.mods.length)edit({main:!session.state.main})
      else toast(t('navigation.addASecondLayerBeforeHidingThe'))
    },
    remove({key}){
      const {main,mods}=session.state
      edit({mods:mods.filter(m=>m!==key),main:mods.length===1||main})
    },
    add(){edit({mods:[...session.state.mods,$('#extra').value]})},
    hide:toggleHUD
  }
  recover.onclick=toggleHUD
  function dispose(){
    recover.onclick=null
    unregister()
    raise.dispose()
  }
  return {actions,toggleHUD,closePanel,raiseRail,fullscreenChanged,dispose}
}
