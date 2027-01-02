import {t,label} from '../i18n/runtime.js'
import {languageSlot} from './languageMenu.js'
import {PREVIEW_MODES} from '../api/actions.js'
import {EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {equipmentIcon} from './equipment.js'
import {escapeHtml as esc,updateMarkup,translatedHtml as th} from './dom.js'
import {engraving,icon} from './icons.js'

const marks={creative:'wand',effects:'spark',context:'sword',scenes:'film',games:'shield'}
export const workspaces=()=>[
  ['creative',t('workspace.creativeTitle'),t('workspace.creativeSummary'),'context',t('common.creative')],
  ['effects',t('workspace.effectsTitle'),t('workspace.effectsSummary'),'effects','VFX'],
  ['context',t('workspace.combatTitle'),t('workspace.combatSummary'),'combat',t('common.combat')],
  ['scenes',t('common.scenes'),t('workspace.scenesSummary'),'meadow-aqueduct-duel',t('common.scenes')],
  ['games','Eteru Game',t('workspace.gamesSummary'),'survival','Eteru Game']
]
export const styleLabels={cinematic:'Cinema',natural:'Natural',stylized:'Stylized',ink:'Ink',cartoon:'Cartoon',toon:'Stepped'}

// Keep the small silhouette identical to the tab icon. The drawn lettering
// follows the active ink color, including light and stepped themes.
export function studioLogo(){
  return `<span class="wsLogo" role="img" aria-label="Eteru VFX">
    <img width="30" height="30" src="./assets/dummy.svg" alt="">
    <svg viewBox="0 0 116 56" aria-hidden="true" fill="currentColor">
      <g transform="translate(6,1) skewX(-9)">
        <path d="M1 0h27l-5 6H8v8h14l-4 6H8v9h18l-5 6H1z"/>
        <path d="M30 7l7-5v9h8l-3 5h-5v10q0 5 7 3l-2 6q-12 2-12-8V16h-4l3-5h1z"/>
        <path fill-rule="evenodd" d="M67 24H52q1 8 14 4l-3 6q-18 5-18-11 0-13 13-13 12 0 9 14zm-15-5h9q0-4-4-4t-5 4z"/>
        <path d="M71 11h7v3q4-5 11-4l-3 7q-8-1-8 7v11h-7zM90 11h7v15q0 8 8 1V11h7v24h-7v-2q-15 8-15-6z"/>
      </g>
      <path fill="var(--accent)" d="m109 0 1.8 4.1L115 6l-4.2 1.8L109 12l-1.8-4.2L103 6l4.2-1.9z"/>
      <g transform="translate(30 41) skewX(-9)">
        <path d="M0 0h5l4 10 4-10h5l-7 15H7zM22 0h14l-2 4h-7v2h7l-2 4h-5v5h-5zM38 0h6l4 4.7L52 0h6l-7 7.4 7 7.6h-6l-4-4.8-4 4.8h-6l7-7.6z"/>
        <path fill="var(--accent)" d="M-28 7.5-6 6l1.5 3zM62 6l22 1.5L60 9z"/>
      </g>
    </svg>
  </span>`
}

// About the current effect: first thing to read, so it sits by the library.
function aboutButton(){
  const title=th('navigation.effectInfo')
  return '<button type="button" class="aboutLaunch" data-act="panel:info" data-tool="info" aria-controls="editor" aria-expanded="false" title="'+title+'" aria-label="'+title+'">'+
    icon('info')+'<span>'+th('common.info')+'</span></button>'
}

export function workspaceNav(mode){
  const combat=mode==='context',scene=mode==='scenes',creative=mode==='creative',survival=mode==='survival'
  const current=survival||mode==='starfield'?'games':mode
  const attr=combat?'data-battle':'data-act'
  const command=(key,ico,name,tip)=>{
    const title=th('workspace.'+tip)
    return '<button type="button" class="'+(name==='library'?'book':'')+'" '+attr+'="'+key+'" title="'+title+'" aria-label="'+title+'">'+
      icon(ico)+'<span>'+th('common.'+name)+'</span></button>'
  }
  const library=combat?'openAttackLibrary':scene?'openSceneLibrary':creative?'openBlocksLibrary':'openEffectsLibrary'
  const random=combat?'randomAttack':scene?'randomScene':creative?'randomBlock':'randomEffect'
  const lower=survival
    ?'<div class="wsSurvivalTag">'+icon('play')+'<span>'+th('workspace.arena')+'</span></div>'
    :command(scene?'scenes':'catalog','library','library',library)+(mode==='effects'?aboutButton():'')+command(combat?'roll':'random','dice','random',random)+
     (combat?command('shuffle','shuffle','shuffle','shuffleHint'):'<div id="now"></div>')
  return '<div class="paper wsDock" data-mode="'+mode+'">'+
    '<div class="wsTabs" role="navigation" aria-label="'+th('common.workspaces')+'">'+
    '<button type="button" class="wsHome" '+attr+'="'+(combat?'exit':'home')+'" title="Eteru VFX · '+th('common.home')+'">'+studioLogo()+'</button>'+
    workspaces().map(([key,title,,,short])=>'<button type="button" data-act="switch:'+key+'" title="'+esc(title)+'" aria-label="'+esc(title)+'"'+(key===current?' aria-current="page"':'')+'>'+engraving(marks[key])+'<span>'+esc(short)+'</span></button>').join('')+
    '</div><div class="wsLibrary">'+lower+'</div></div>'
}

// The same end on every bar: what is where, full screen, export, language.
export function guideButton(){
  return '<button type="button" class="guideLaunch" data-act="guide" title="'+th('guide.open')+'" aria-label="'+th('guide.open')+'">'+icon('help')+'</button>'
}
export function exportButton(subject){
  const title=th(subject==='fight'?'workspace.exportFight':'workspace.exportScene')
  return '<button type="button" class="outLaunch" data-act="export" aria-haspopup="dialog" title="'+title+'" aria-label="'+title+'">'+icon('download')+'<span>'+th('common.export')+'</span></button>'
}

export function sceneLooks(){
  const styles=Object.entries(styleLabels).map(([key,style])=>{
    const name=esc(label('common',style))
    return '<button data-act="set:style:'+key+'" data-scene-look="'+key+'" title="'+(key==='toon'?th('workspace.steppedCartoon'):name)+'">'+name+'</button>'
  }).join('')
  return '<div class="paper bar sceneLooks" role="group" aria-label="'+th('workspace.sceneStyle')+'">'+
    '<b>'+icon('image')+' '+th('common.style')+'</b>'+styles+
    '<button type="button" class="sceneSound" data-act="sound" title="'+th('controls.previewSoundM')+'" aria-label="'+th('controls.previewSoundM')+'" aria-pressed="false" hidden>'+icon('sound')+'<span>'+th('survivalMenu.sound')+'</span></button>'+
    '<button type="button" class="sceneMist" data-act="sceneMist" title="'+th('workspace.toggleMist')+'" aria-label="'+th('common.groundMist')+'" aria-pressed="false" hidden>'+icon('mist')+'<span>'+th('common.mist')+'</span></button>'+
    '<span class="line"></span>'+guideButton()+
    '<button type="button" class="sceneFull" data-act="full" title="'+th('navigation.fullscreenF')+'" aria-label="'+th('navigation.fullscreenF')+'">'+icon('full')+'</button>'+
    exportButton('scene')+languageSlot+'</div>'+
    '<div class="paper bar sceneLooks actorLooks" role="group" aria-label="'+th('common.characters')+'" hidden>'+
    '<strong>'+th('common.characters')+'</strong>'+
    '<button data-act="actorCostume:classic" data-costume="classic" title="'+th('workspace.classicTip')+'">'+th('common.classic')+'</button>'+
    '<button data-act="actorCostume:ornate" data-costume="ornate" title="'+th('workspace.ornateTip')+'">'+th('common.ornate')+'</button></div>'
}

const practiceTypes=new Set(['melee','archery','cast','summon','throw','ground','movement'])
const $=q=>document.querySelector(q)

export function updateStudioBar({stage,currentDoc,practice,actorsEnabled,previewActorMode,nodeGraph,
  timeline,debugDrawer,liveBridge,creativeMode}){
  const bn=$('#btnNodes'),bs=$('#btnSequencer'),bd=$('#btnDebug'),bl=$('#btnLive')
  const actorSelect=$('#actorPreview')
  const practiceButton=$('#practiceToggle')
  if(practiceButton){
    const type=stage.getPreviewBinding?.()?.profile.action
    practiceButton.hidden=!!currentDoc||!practiceTypes.has(type)
    practiceButton.setAttribute('aria-pressed',String(!!practice))
    $('#practiceHud').hidden=!practice
  }
  const actorToggle=$('#actorToggle')
  if(actorToggle){
    actorToggle.hidden=!!currentDoc||stage.flat===true
    actorToggle.setAttribute('aria-pressed',String(actorsEnabled))
    actorToggle.title=t(actorsEnabled?'workspace.actorsOn':'workspace.actorsOff')+' · '+t('navigation.previewChoreography')
  }
  if(actorSelect){
    actorSelect.hidden=!!currentDoc||stage.flat===true
    const plan=stage?.getPreviewBinding?.()
    const name=plan?label('encounter',previewActorMode==='auto'?plan.profile.label:PREVIEW_MODES[previewActorMode]):t('encounter.equipment')
    const weapon=plan?.rig.weapon
    updateMarkup(actorSelect,(weapon?equipmentIcon(weapon):icon('path'))+'<span>'+esc(name)+'</span>')
    actorSelect.title=weapon?label('encounter',EQUIPMENT_LABELS[weapon])+' · '+t('navigation.chooseEquipmentAndMotion'):t('workspace.tryWithActor')
  }
  if(bn)bn.setAttribute('aria-pressed',String(Boolean(nodeGraph?.open)))
  if(bs)bs.setAttribute('aria-pressed',String(Boolean(timeline?.nle&&!timeline?.compact)))
  if(bd)bd.setAttribute('aria-pressed',String(Boolean(debugDrawer?.open)))
  const bcr=$('#btnCreativeOpen')
  if(bcr)bcr.setAttribute('aria-pressed',String(Boolean(creativeMode)))
  if(bl){
    bl.setAttribute('aria-pressed',String(Boolean(liveBridge?.popOpen)))
    bl.dataset.liveState=liveBridge?.state||'disconnected'
    const count=liveBridge?.pending||0
    bl.querySelector('span').textContent=count?t('common.live')+' · '+count:liveBridge?.state==='cooking'?t('workspace.aiWorking'):t('common.live')
  }
  const drawer=!!(nodeGraph?.open||debugDrawer?.open||liveBridge?.popOpen)
  $('#crEffectTab')?.setAttribute('aria-pressed',String(!drawer&&timeline.nle))
  $('#crCameraTab')?.setAttribute('aria-pressed',String(!drawer&&!timeline.nle))
  document.body.classList.toggle('crAux',creativeMode&&drawer)
}
