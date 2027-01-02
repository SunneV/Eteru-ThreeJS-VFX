import {t,label as term} from '../i18n/runtime.js'
import {projectTitle} from './projectTitle.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {sceneLabel,scenePartName} from './sceneText.js'
import {languageSlot} from './languageMenu.js'
import {controlsOf} from '../core/registry.js'
import {qualities as qualityLabels} from '../api/state.js'
import {names} from '../i18n/lang.js'
import {escapeHtml as esc,updateMarkup,translatedHtml as th} from './dom.js'
import {icon,compass} from './icons.js'
import {creatorLinks} from './about.js'
import {btn,ib,split,num,pad,pressed,tools} from './editorButtons.js'
import {guideButton,workspaceNav,sceneLooks} from './workspaceNav.js'
import {manualControlEnabled} from './practice.js'
import {versionBarHtml} from './versionBar.js'

const $=q=>document.querySelector(q)
const shieldlessScenarios=new Set(['passive','crowd'])

// Change its look, change what surrounds it, take it apart.
const toolGroups=new Set(['wind','layers'])

export function mountHud(hud,{pic,timeline,liveBridge,sceneView=undefined}){
  const toolButtons=Object.entries(tools()).filter(([k])=>k!=='info').map(([k,[i,label,title]])=>(toolGroups.has(k)?split:'')+
    btn('panel:'+k,pic(i)+'<span>'+esc(label)+'</span>',title||label,'','data-tool="'+k+'" aria-controls="editor" aria-expanded="false"')).join('')
  hud.innerHTML='<div class="toolbar">'+
    '<div class="wsSlot">'+workspaceNav(sceneView?'scenes':'effects')+'</div>'+sceneLooks()+
    `<nav aria-label="${th('common.tools')}" class="paper bar tools">`+toolButtons+
    '<div class="edits">'+split+ib('undo','undo',t('navigation.undoCtrlZ'),'','id="undo"')+ib('redo','redo',t('navigation.redoCtrlY'),'','id="redo"')+'</div></nav>'+
    '<div class="paper bar actions">'+
    btn('railToggle',icon('rail')+`<span>${th('common.effects')}</span>`,t('navigation.effectList'),'','id="railToggle" aria-controls="rail"')+split+
    btn('jsIndex',icon('code')+'<span>JS</span>',t('navigation.javaScriptCatalogJ'),'codeIndex')+
    guideButton()+ib('full',document.fullscreenElement?'exit':'full',t('navigation.fullscreenF'),'','id="full"')+
    btn('export',icon('download')+`<span>${th('common.export')}</span>`,t('navigation.exportOrLoadAProject'),'green export','aria-haspopup="dialog"')+languageSlot+'</div></div>'+
    `<div class="paper bar" id="studioProBar" aria-label="${th('navigation.studioProTools')}">`+
      btn('crTrack:effect',icon('layers')+`<span>${th('common.effect')}</span>`,t('navigation.effectTracks'),'crTrackTab','id="crEffectTab"')+
      btn('crTrack:camera',icon('camera')+`<span>${th('common.camera')}</span>`,t('navigation.cameraTimeline'),'crTrackTab','id="crCameraTab"')+
      btn('toggleActor',icon('mannequin')+`<span>${th('common.actors')}</span>`,t('navigation.previewChoreography'),'','id="actorToggle" aria-pressed="true"')+
      btn('context',t('encounter.equipment'),t('navigation.chooseEquipmentAndMotion'),'','id="actorPreview"')+
      (manualControlEnabled?btn('practice',t('navigation.playWasd'),t('navigation.controlTheActorWithWasd'),'','id="practiceToggle"'):'')+split+
      btn('drawer:nodes',icon('graph')+`<span>${th('navigation.nodes')}</span>`,t('navigation.nodeGraphInspectorN'),'','id="btnNodes" aria-pressed="false"')+
      btn('nleMode',icon('tracks')+`<span>${th('guide.sequencer')}</span>`,t('navigation.multiTrackNleSequencerT'),'','id="btnSequencer" aria-pressed="false"')+
      btn('drawer:debug',icon('bug')+`<span>${th('navigation.debug')}</span>`,t('navigation.liveDebugger3dGizmosD'),'','id="btnDebug" aria-pressed="false"')+
      btn('openCreativeCurrent',icon('pencil')+`<span>${th('common.edit')}</span>`,t('navigation.openInVfxStudioCreativeShiftC'),'','id="btnCreativeOpen" aria-pressed="false"')+
      (liveBridge.available?split+btn('liveToggle',`<i class="liveDotMini"></i><span>${th('common.live')}</span>`,t('navigation.liveMcpSyncShiftL'),'','id="btnLive" aria-pressed="false"')+
        ib('liveHelp','plug',t('navigation.connectAnAiAssistantViaMcp'),'','id="btnLiveHelp"'):'')+
    '</div>'+
    '<div class="paper shieldHealth" id="shieldHealth" hidden></div>'+
    '<div class="paper bar" id="soloBanner" hidden></div>'+versionBarHtml()+
    '<div class="paper bar cameraBar">'+
      `<div class="paper bar seedBar" role="group" aria-label="${th('navigation.effectVariation')}">`+
      `<label>${th('common.seed')} <input class="inp" id="quickSeed" type="number" inputmode="numeric" min="0" max="4294967295" step="1"></label>`+
      btn('seed',icon('dice')+`<span>${th('navigation.roll')}</span>`,t('navigation.newSeedAndReplay'))+
      ib('variationLink','link',t('controls.copyVariationLink'))+'</div>'+
      `<div id="viewSwitch" role="group" aria-label="${th('navigation.cameraMode')}"></div>`+split+
    ib('out','minus',t('navigation.zoomOut'),'')+ib('resetView','focus',t('navigation.resetCamera0'),'')+ib('in','plus',t('navigation.zoomIn'),'')+'</div>'+
    (manualControlEnabled?`<div id="practiceHud" class="paper bar" hidden><b>WASD</b> ${th('navigation.move')} <b>${th('navigation.click')}</b> ${th('navigation.attack')} <b>${th('navigation.hold')}</b> ${th('navigation.charge')} <span id="practiceStatus"></span>`+
    btn('practice',t('navigation.exitEsc'),t('navigation.exitPractice'),'action')+'</div>':'')+
    timeline.template()+
    '<div class="paper bar statusBar">'+
    btn('panel:wind',compass()+'<span id="force"></span>',t('navigation.windDirectionAndSpeed'),'windReadout')+split+
    btn('quality',`<span id="qualityLabel">${th('common.auto')}</span>`+icon('chevron'),t('navigation.renderQuality'),'','id="quality"')+split+
    btn('panel:tech',icon('pulse')+'<span id="metrics">LOD</span>',t('navigation.performanceAndRefreshRate'),'','data-tool="tech" aria-controls="editor"')+'</div>'
  timeline.connect()
  if(!$('#creatorMark')){
    $('#stage').insertAdjacentHTML('beforeend',
      `<aside id="creatorMark" class="creatorLinks" aria-label="${th('navigation.creatorAndVersion')}">`+creatorLinks(true)+'</aside>')
  }
  return compassUpdate(hud)
}

function compassUpdate(hud){
  const rose=hud.querySelector('#rose'),needle=hud.querySelector('#needle')
  let lastAngle,lastDirection
  return (stage,direction)=>{
    const angle=(stage?.azimuth()||0)*(180/Math.PI)
    if(lastAngle===angle&&lastDirection===direction)return
    lastAngle=angle
    lastDirection=direction
    rose.style.transform='rotate('+angle+'deg)'
    needle.style.transform='rotate('+(direction+angle)+'deg)'
  }
}

export function updateStats(stage,state,isPlaying,shownFPS){
  const d=stage.stats?.()
  if(!d)return
  const summary=(isPlaying?(shownFPS||'…')+' FPS':t('navigation.paused'))+' · '+(stage.flat?'2D':'LOD '+d.lod)
  const metrics=$('#metrics')
  if(metrics.textContent!==summary)metrics.textContent=summary
  const detail=$('#statistics')
  if(!detail)return
  const txt=summary+(state.hz?' · '+state.hz+' Hz':'')
  if(stage.flat){
    updateMarkup(detail,'<b>'+txt+`</b><br>${th('navigation.simplified2dPreviewEnableWebGl2')}`)
    return
  }
  const pool=d.cache?'<br>'+th('workspace.cacheSummary',{
    entries:num(d.cache.entries),size:num(d.cache.bytes/1048576,1),hits:num(d.cache.hits)
  }):''
  updateMarkup(detail,'<b>'+esc(txt)+'</b><br>'+num(d.distance,1)+' m · '+num(d.instances)+' '+th('navigation.instancesAndObjects')+pool)
}

// Setting an unchanged reflected attribute still notifies observers. Keep
// persistent controls mounted and only write options that change on a cut.
function setPressed(button,active){
  const value=String(active)
  if(button.getAttribute('aria-pressed')!==value)button.setAttribute('aria-pressed',value)
}
function setHidden(node,hidden){
  if(node.hidden!==hidden)node.hidden=hidden
}

export function updateHud(hud,{state,currentDoc,soloContext,sceneView,creativeMode,fav,stage,rail,speed,
  isPlaying,replay,canUndo,canRedo,audio=false}){
  const s=state,on=fav.has(s.id)
  const sb=$('#soloBanner')
  if(sb){
    setHidden(sb,!soloContext)
    if(soloContext?.scene){
      const {scene,start,partLabel}=soloContext
      updateMarkup(sb,`<span class="soloTag">${th('navigation.solo')}</span><span class="soloName">`+esc(scenePartName(partLabel))+'</span>'+
        btn('sceneEffectsBack',icon('left')+` ${t('navigation.sceneEffects')}`,t('navigation.returnToTheList'),'seg')+
        btn('playScene:'+scene+':'+start,icon('play')+` ${t('navigation.inScene')}`,t('navigation.playWithAllEffectsAndActors'),'seg'))
    }else if(soloContext){
      const part=esc(term('creativeParts',soloContext.partLabel))
      updateMarkup(sb,`<span class="soloTag">${th('navigation.soloPart')}</span><span class="soloName" title="`+part+'">'+part+'</span>'+
        btn('soloBack',icon('left')+'<span>'+th('workspace.backToId',{id:soloContext.parentId})+'</span>',t('navigation.returnToFullPreset'),'seg')+
        btn('soloGraph','⑂ '+th('filters.graph'),t('navigation.returnToComponentGraph'),'seg'))
    }else updateMarkup(sb,'')
  }
  const group=$('#viewSwitch')
  const mode=creativeMode?'creative':sceneView?'scenes':'effects'
  if(document.body.dataset.workspace!==mode)document.body.dataset.workspace=mode
  if($('#hud .wsDock').dataset.mode!==mode){
    $('#hud .wsSlot').innerHTML=workspaceNav(mode)
    const editor=$('#editor')
    $('#hud .aboutLaunch')?.setAttribute('aria-expanded',String(!editor.hidden&&editor.dataset.panel==='info'))
  }
  for(const choice of hud.querySelectorAll('[data-scene-look]'))setPressed(choice,choice.dataset.sceneLook===s.style)
  const scene=sceneView?stage?.getSceneInstance?.():null
  const speaker=hud.querySelector('.sceneSound')
  setHidden(speaker,!sceneView||!currentDoc?.resolved?.sound)
  setPressed(speaker,audio)
  const mist=hud.querySelector('.sceneMist')
  setHidden(mist,scene?.mistEnabled===undefined)
  setPressed(mist,!!scene?.mistEnabled)
  const classic=scene?.classicActors
  const outfits=hud.querySelector('.actorLooks')
  setHidden(outfits,classic===undefined)
  if(!outfits.hidden)for(const button of outfits.querySelectorAll('[data-costume]')){
    setPressed(button,(button.dataset.costume==='classic')===classic)
  }
  const quickSeed=$('#quickSeed')
  if(quickSeed&&document.activeElement!==quickSeed)quickSeed.value=s.seed
  const canFly=!!(sceneView&&stage?.flight),flying=canFly&&stage.flight.active
  const viewKey=s.viewMode+'-'+sceneView+'-'+canFly+'-'+flying
  if(group.dataset.key!==viewKey){
    group.dataset.key=viewKey
    const modes=[['normal','eye',sceneView?t('navigation.sideView'):t('controls.normal')],['cinema','film',t('controls.cinematic')]]
    const buttons=modes.map(([k,symbol,title])=>
      btn('view:'+k,icon(symbol)+'<span>'+esc(title)+'</span>',title+' (C)','',pressed(!flying&&s.viewMode===k)))
    if(canFly){
      const label=t('navigation.freeCamera')
      buttons.push(btn('view:free',icon('camera')+'<span>WASD</span>',label+' (V) · '+t('navigation.flightControls'),'flyCamera',pressed(flying)))
      if(flying)buttons.push('<div class="paper flyHelp" role="status"><b>'+esc(label)+'</b> '+th('navigation.flightControls')+'</div>')
    }
    group.innerHTML=buttons.join('')
  }
  const entry=SCENE_BY_ID[currentDoc?.sceneId]
  const [label,desc]=currentDoc?[sceneLabel(entry,projectTitle(currentDoc.raw))||t('common.scene'),
    sceneLabel(entry,currentDoc.raw.description)||term('catalogTerms',currentDoc.raw.level)]:names(s)
  const current=currentDoc?label:controlsOf(s).count?label.replace(/\s*×\d+$/,'')+' ×'+s.count:label
  const playback=currentDoc?term('catalogTerms',currentDoc.raw.level):(s.shieldMode==='still'?t('navigation.static'):s.loop?t('navigation.loop'):t('navigation.oneShot'))
  const info=currentDoc?playback:'#'+pad(s.id)+' · '+playback
  updateMarkup($('#now'),creativeMode?btn('renameProject','<span class="words"><b>'+esc(current)+'</b></span>'+icon('pencil'),`${t('navigation.renameProject')} `+current,'summary'):
  btn(sceneView?'scenes':'catalog','<span class="words"><b>'+esc(current)+'</b><small>'+esc(info)+'</small></span>',current+' · '+info+' — '+desc,'summary')+
  btn('fav',icon('star',on),on?t('navigation.removeFromFavorites'):t('navigation.addToFavorites'),'fav',pressed(on)))
  rail.sync()
  setHidden($('#shieldHealth'),!!currentDoc||!controlsOf(s).active?.(s)||s.main===false||shieldlessScenarios.has(stage.getPreviewBinding?.()?.scenario))
  const quality=$('#qualityLabel')
  const qualityName=term('editorTerms',qualityLabels[s.quality])
  if(quality.textContent!==qualityName)quality.textContent=qualityName
  updateMarkup($('#speed'),num(speed)+'×'+icon('chevron'))
  const toggle=$('#toggle')
  const action=isPlaying?t('navigation.pauseSpace'):replay?t('navigation.replaySpace'):t('navigation.playSpace')
  if(toggle.title!==action)toggle.title=action
  if(toggle.getAttribute('aria-label')!==action)toggle.setAttribute('aria-label',action)
  updateMarkup(toggle,icon(isPlaying?'pause':replay?'restart':'play'))
  const undo=$('#undo'),redo=$('#redo')
  const disableUndo=!canUndo,disableRedo=!canRedo
  if(undo.disabled!==disableUndo)undo.disabled=disableUndo
  if(redo.disabled!==disableRedo)redo.disabled=disableRedo
}
