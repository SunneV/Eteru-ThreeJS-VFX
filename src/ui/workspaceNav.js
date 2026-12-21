import {PREVIEW_MODES} from '../api/actions.js'
import {EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {equipmentIcon} from './equipment.js'
import {escapeHtml as esc,updateMarkup} from './dom.js'
import {engraving,icon} from './icons.js'

const marks={creative:'wand',effects:'spark',context:'sword',scenes:'film',survival:'shield'}
export const workspaces=[
  ['creative','Creative Studio','Build layers, draw paths and edit transitions.','context','Creative'],
  ['effects','VFX Catalog','Browse effects and compare variants.','effects','VFX'],
  ['context','Combat Studio','Direct attacks, defenses and impacts.','combat','Combat'],
  ['scenes','Scenes','Play a sequence or jump to a shot.','meadow-aqueduct-duel','Scenes'],
  ['survival','Eteru Survival','Survive endless waves with cel-shaded pawns, clipmap grass and VFX.','survival','Survival']
]
export const styleLabels={cinematic:'Cinema',natural:'Natural',stylized:'Stylized',ink:'Ink',cartoon:'Cartoon',toon:'Stepped'}

// Keep the small silhouette identical to the tab icon. The drawn lettering
// follows the active ink color, including light and stepped themes.
export function studioLogo(){
  return `<span class="wsLogo" role="img" aria-label="Eteru ThreeJS VFX">
    <img width="30" height="30" src="./assets/dummy.svg" alt="">
    <svg viewBox="0 0 116 56" aria-hidden="true" fill="currentColor">
      <g transform="translate(6,1) skewX(-9)">
        <path d="M1 0h27l-5 6H8v8h14l-4 6H8v9h18l-5 6H1z"/>
        <path d="M30 7l7-5v9h8l-3 5h-5v10q0 5 7 3l-2 6q-12 2-12-8V16h-4l3-5h1z"/>
        <path fill-rule="evenodd" d="M67 24H52q1 8 14 4l-3 6q-18 5-18-11 0-13 13-13 12 0 9 14zm-15-5h9q0-4-4-4t-5 4z"/>
        <path d="M71 11h7v3q4-5 11-4l-3 7q-8-1-8 7v11h-7zM90 11h7v15q0 8 8 1V11h7v24h-7v-2q-15 8-15-6z"/>
      </g>
      <path fill="var(--accent)" d="m109 0 1.8 4.1L115 6l-4.2 1.8L109 12l-1.8-4.2L103 6l4.2-1.9z"/>
      <text x="1" y="54" textLength="111" lengthAdjust="spacingAndGlyphs" font-family="Arial,sans-serif" font-size="15" font-weight="800" letter-spacing="1.5">ThreeJS VFX</text>
    </svg>
  </span>`
}

export function workspaceNav(mode){
  const combat=mode==='context',scene=mode==='scenes',creative=mode==='creative',survival=mode==='survival'
  const attr=combat?'data-battle':'data-act'
  const command=(key,ico,text,title)=>'<button type="button" class="'+(text==='Library'?'book':'')+'" '+attr+'="'+key+'" title="'+title+'" aria-label="'+title+'">'+icon(ico)+'<span>'+text+'</span></button>'
  const subject=combat?'attack':scene?'scene':creative?'effect or block':'effect'
  const lower=survival
    ?'<div class="wsSurvivalTag">'+icon('play')+'<span>Eteru Survival · Roguelite Arena</span></div>'
    :command(scene?'scenes':'catalog','layers','Library','Eteru-ThreeJS-VFX · Open '+subject+' library (K)')+
     command(combat?'roll':'random','dice','Random','Random '+subject+' (L)')+
     (combat?command('shuffle','shuffle','Shuffle','Change attack automatically after each take'):'<div id="now"></div>')
  return '<div class="paper wsDock" data-mode="'+mode+'">'+
    '<div class="wsTabs" role="navigation" aria-label="Workspaces">'+
    '<button type="button" class="wsHome" '+attr+'="'+(combat?'exit':'home')+'" title="Eteru ThreeJS VFX · Home">'+studioLogo()+'</button>'+
    workspaces.map(([key,title,,,short])=>'<button type="button" data-act="switch:'+key+'" title="'+title+'" aria-label="'+title+'"'+(key===mode?' aria-current="page"':'')+'>'+engraving(marks[key])+'<span>'+short+'</span></button>').join('')+
    '</div><div class="wsLibrary">'+lower+'</div></div>'
}

export function exportButton(subject){
  return '<button type="button" class="outLaunch" data-act="export" aria-haspopup="dialog" title="Export '+subject+'" aria-label="Export '+subject+'">'+icon('download')+'<span>Export</span></button>'
}

export function sceneLooks(){
  return '<div class="paper bar sceneLooks" role="group" aria-label="Scene style">'+
    '<b>'+icon('image')+' Style</b>'+Object.entries(styleLabels).map(([key,label])=>
      '<button data-act="set:style:'+key+'" data-scene-look="'+key+'" title="'+(key==='toon'?'Stepped cartoon · 15 fps':label)+'">'+label+'</button>').join('')+
    '<button type="button" class="sceneMist" data-act="sceneMist" title="Toggle ground mist" aria-label="Ground mist" aria-pressed="false" hidden>'+icon('mist')+'<span>Mist</span></button>'+
    exportButton('scene')+'</div>'+
    '<div class="paper bar sceneLooks actorLooks" role="group" aria-label="Characters" hidden>'+
    '<strong>Characters</strong>'+
    '<button data-act="actorCostume:classic" data-costume="classic" title="Simple characters with the original silhouette">Classic</button>'+
    '<button data-act="actorCostume:ornate" data-costume="ornate" title="Show ceremonial dress and ornaments">Ornate</button></div>'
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
    actorToggle.textContent='Actors '+(actorsEnabled?'ON':'OFF')
  }
  if(actorSelect){
    actorSelect.hidden=!!currentDoc||stage.flat===true
    const plan=stage?.getPreviewBinding?.()
    const label=plan?(previewActorMode==='auto'?plan.profile.label:PREVIEW_MODES[previewActorMode]):'Context'
    const weapon=plan?.rig.weapon
    updateMarkup(actorSelect,(weapon?equipmentIcon(weapon):icon('layers'))+'<span>'+esc(label)+'</span>')
    actorSelect.title=weapon?EQUIPMENT_LABELS[weapon]+' · Choose equipment and motion':'Try with an actor'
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
    bl.querySelector('span').textContent=count?'Live · '+count:liveBridge?.state==='cooking'?'AI working':'Live'
  }
  const drawer=!!(nodeGraph?.open||debugDrawer?.open||liveBridge?.popOpen)
  $('#crEffectTab')?.setAttribute('aria-pressed',String(!drawer&&timeline.nle))
  $('#crCameraTab')?.setAttribute('aria-pressed',String(!drawer&&!timeline.nle))
  document.body.classList.toggle('crAux',creativeMode&&drawer)
}
