import {controlsOf} from '../core/registry.js'
import {qualities as qualityLabels} from '../api/state.js'
import {names} from '../i18n/lang.js'
import {escapeHtml as esc,updateMarkup} from './dom.js'
import {icon,compass} from './icons.js'
import {creatorLinks} from './about.js'
import {btn,ib,split,num,pad,pressed,tools} from './editorButtons.js'
import {workspaceNav,sceneLooks} from './workspaceNav.js'
import {manualControlEnabled} from './practice.js'

const $=q=>document.querySelector(q)
const shieldlessScenarios=new Set(['passive','crowd'])

export function mountHud(hud,{pic,timeline,liveBridge,sceneView}){
  const toolButtons=Object.entries(tools).map(([k,[i,label,title]])=>
    btn('panel:'+k,pic(i)+'<span>'+label+'</span>',title||label,'','data-tool="'+k+'" aria-controls="editor" aria-expanded="false"')).join('')
  hud.innerHTML='<div class="toolbar">'+
    '<div class="wsSlot">'+workspaceNav(sceneView?'scenes':'effects')+'</div>'+sceneLooks()+
    '<nav aria-label="Tools" class="paper bar tools">'+toolButtons+
    '<div class="edits">'+split+ib('undo','undo','Undo (Ctrl+Z)','','id="undo"')+ib('redo','redo','Redo (Ctrl+Y)','','id="redo"')+'</div></nav>'+
    '<div class="paper bar actions">'+
    btn('railToggle',icon('rail')+'<span>Effects</span>','Effect list','','id="railToggle" aria-controls="rail"')+split+
    btn('jsIndex',icon('code')+'<span>JS</span>','JavaScript catalog (J)','codeIndex')+
    ib('help','help','About & shortcuts (?)','help')+ib('full',document.fullscreenElement?'exit':'full','Fullscreen (F)','','id="full"')+
    btn('export',icon('download')+'<span>Export</span>','Export or load a project','green export','aria-haspopup="dialog"')+'</div></div>'+
    '<div class="paper bar" id="studioProBar" aria-label="Studio Pro tools">'+
      btn('crTrack:effect',icon('layers')+'<span>Effect</span>','Effect tracks','crTrackTab','id="crEffectTab"')+
      btn('crTrack:camera',icon('film')+'<span>Camera</span>','Camera timeline','crTrackTab','id="crCameraTab"')+
      btn('toggleActor','Actors','Preview choreography','','id="actorToggle" aria-pressed="true"')+
      btn('context','Context','Choose equipment and motion','','id="actorPreview"')+
      (manualControlEnabled?btn('practice','Play · WASD','Control the actor with WASD','','id="practiceToggle"'):'')+split+
      btn('drawer:nodes','<span>Nodes</span>','Node Graph Inspector (N)','','id="btnNodes" aria-pressed="false"')+
      btn('nleMode','<span>NLE</span>','Multi-Track NLE Sequencer (T)','','id="btnSequencer" aria-pressed="false"')+
      btn('drawer:debug','<span>Debug</span>','Live Debugger & 3D Gizmos (D)','','id="btnDebug" aria-pressed="false"')+
      btn('openCreativeCurrent',icon('wand')+'<span>Creative</span>','Open in VFX Studio Creative (Shift+C)','','id="btnCreativeOpen" aria-pressed="false"')+
      btn('spellReview','<span>Review 9</span>','Review the nine Arcane Forms','','aria-controls="spellReview"')+
      (liveBridge.available?btn('liveToggle','<i class="liveDotMini"></i><span>Live</span>','Live MCP Sync (Shift+L)','','id="btnLive" aria-pressed="false"')+
        btn('liveHelp','?','Connect an AI assistant via MCP','','id="btnLiveHelp" aria-label="Connect an AI assistant via MCP"'):'')+
    '</div>'+
    '<div class="paper shieldHealth" id="shieldHealth" hidden></div>'+
    '<div class="paper bar" id="soloBanner" hidden></div>'+
    '<div class="paper bar cameraBar">'+
      '<div class="paper bar seedBar" role="group" aria-label="Effect variation">'+
      '<label>Seed <input class="inp" id="quickSeed" type="number" inputmode="numeric" min="0" max="4294967295" step="1"></label>'+
      btn('seed',icon('dice')+'<span>Roll</span>','New seed and replay','green')+
      ib('variationLink','link','Copy variation link')+'</div>'+
      '<div id="viewSwitch" role="group" aria-label="Camera mode"></div>'+split+
    ib('out','minus','Zoom out (−)','')+ib('resetView','focus','Reset camera (0)','')+ib('in','plus','Zoom in (+)','')+'</div>'+
    (manualControlEnabled?'<div id="practiceHud" class="paper bar" hidden><b>WASD</b> Move · <b>Click</b> Attack · <b>Hold</b> Charge <span id="practiceStatus"></span>'+
    btn('practice','Exit · Esc','Exit practice','action')+'</div>':'')+
    timeline.template()+
    '<div class="paper bar statusBar">'+
    btn('panel:wind',compass()+'<span id="force"></span>','Wind direction and speed','windReadout')+split+
    btn('quality','<span id="qualityLabel">Auto</span>'+icon('chevron'),'Render quality','','id="quality"')+split+
    btn('panel:tech',icon('pulse')+'<span id="metrics">LOD</span>','Performance and refresh rate','','data-tool="tech" aria-controls="editor"')+'</div>'
  timeline.connect()
  if(!$('#creatorMark')){
    $('#stage').insertAdjacentHTML('beforeend',
      '<aside id="creatorMark" class="creatorLinks" aria-label="Creator and version">'+creatorLinks(true)+'</aside>')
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
  const summary=(isPlaying?(shownFPS||'…')+' FPS':'Paused')+' · '+(stage.flat?'2D':'LOD '+d.lod)
  const metrics=$('#metrics')
  if(metrics.textContent!==summary)metrics.textContent=summary
  const detail=$('#statistics')
  if(!detail)return
  const txt=summary+(state.hz?' · '+state.hz+' Hz':'')
  if(stage.flat){
    updateMarkup(detail,'<b>'+txt+'</b><br>Simplified 2D preview. Enable WebGL 2 and reload for the full simulation.')
    return
  }
  const pool=d.cache?'<br>Cache · '+d.cache.entries+' FX · ~'+num(d.cache.bytes/1048576,1)+' MiB · '+d.cache.hits+' hits':''
  updateMarkup(detail,'<b>'+txt+'</b><br>'+num(d.distance,1)+' m · '+d.instances.toLocaleString('en-US')+' instances and objects'+pool)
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
  isPlaying,replay,canUndo,canRedo}){
  const s=state,on=fav.has(s.id)
  const sb=$('#soloBanner')
  if(sb){
    setHidden(sb,!soloContext)
    if(soloContext?.scene){
      const {scene,start,partLabel}=soloContext
      updateMarkup(sb,'<span class="soloTag">Solo</span><span class="soloName">'+esc(partLabel)+'</span>'+
        btn('sceneEffectsBack',icon('left')+' Scene effects','Return to the list','seg')+
        btn('playScene:'+scene+':'+start,icon('play')+' In scene','Play with all effects and actors','seg'))
    }else if(soloContext){
      updateMarkup(sb,'<span class="soloTag">Solo Part</span><span class="soloName" title="'+esc(soloContext.partLabel)+'">'+esc(soloContext.partLabel)+'</span>'+
        btn('soloBack',icon('left')+'<span>Back to #'+esc(soloContext.parentId)+'</span>','Return to full preset','seg')+
        btn('soloGraph','⑂ Graph','Return to Component Graph','seg'))
    }else updateMarkup(sb,'')
  }
  const group=$('#viewSwitch')
  const mode=creativeMode?'creative':sceneView?'scenes':'effects'
  if(document.body.dataset.workspace!==mode)document.body.dataset.workspace=mode
  if($('#hud .wsDock').dataset.mode!==mode)$('#hud .wsSlot').innerHTML=workspaceNav(mode)
  for(const choice of hud.querySelectorAll('[data-scene-look]'))setPressed(choice,choice.dataset.sceneLook===s.style)
  const scene=sceneView?stage?.getSceneInstance?.():null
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
  const viewKey=s.viewMode+'-'+sceneView
  if(group.dataset.key!==viewKey){
    group.dataset.key=viewKey
    group.innerHTML=[['normal','eye',sceneView?'Side view':'Normal'],['cinema','film','Cinematic']].map(([k,symbol,title])=>
      btn('view:'+k,icon(symbol)+'<span>'+title+'</span>',title+' (C)',s.viewMode===k?'green':'',pressed(s.viewMode===k))).join('')
  }
  const [label,desc]=currentDoc?[currentDoc.raw.name||'Scene',currentDoc.raw.description||currentDoc.raw.level]:names(s)
  const current=currentDoc?label:controlsOf(s).count?label.replace(/\s*×\d+$/,'')+' ×'+s.count:label
  const playback=currentDoc?currentDoc.raw.level:(s.shieldMode==='still'?'Static':s.loop?'Loop':'One-shot')
  const info=currentDoc?playback:'#'+pad(s.id)+' · '+playback
  updateMarkup($('#now'),creativeMode?btn('renameProject','<span class="words"><b>'+esc(current)+'</b></span>'+icon('pencil'),'Rename project · '+current,'summary'):
  btn(sceneView?'scenes':'catalog','<span class="words"><b>'+esc(current)+'</b><small>'+esc(info)+'</small></span>',current+' · '+info+' — '+desc,'summary')+
  btn('fav',icon('star',on),on?'Remove from favorites':'Add to favorites','fav',pressed(on)))
  rail.sync()
  setHidden($('#shieldHealth'),!!currentDoc||!controlsOf(s).active?.(s)||s.main===false||shieldlessScenarios.has(stage.getPreviewBinding?.()?.scenario))
  const quality=$('#qualityLabel')
  if(quality.textContent!==qualityLabels[s.quality])quality.textContent=qualityLabels[s.quality]
  updateMarkup($('#speed'),num(speed)+'×'+icon('chevron'))
  const toggle=$('#toggle')
  const action=isPlaying?'Pause (Space)':replay?'Replay (Space)':'Play (Space)'
  if(toggle.title!==action)toggle.title=action
  if(toggle.getAttribute('aria-label')!==action)toggle.setAttribute('aria-label',action)
  updateMarkup(toggle,icon(isPlaying?'pause':replay?'restart':'play'))
  const undo=$('#undo'),redo=$('#redo')
  const disableUndo=!canUndo,disableRedo=!canRedo
  if(undo.disabled!==disableUndo)undo.disabled=disableUndo
  if(redo.disabled!==disableRedo)redo.disabled=disableRedo
}
