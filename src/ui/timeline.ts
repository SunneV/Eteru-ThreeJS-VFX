import {translatedHtml as th} from './dom.js'
import {t} from '../i18n/runtime.js'
import {mountCombatTracks} from './combatTracks.js'
import {bindTimelineControls,bindLaneControls,renderTicks,renderSelection} from './timelineControls.js'
import {syncPlayback,visibleStart} from './timelinePlayback.js'
import {durationField} from './durationField.js'
import {impactLabels,impactGraph} from './impactTrack.js'
import {icon} from './icons.js'
import {renderLanes} from './timelineView.js'
import {lang,timecode} from '../i18n/lang.js'

export {visibleStart}
const clamp=x=>Math.max(0,Math.min(1,x))
export function timeWindow(from,to){
  const a=clamp(Math.min(from,to)),b=clamp(Math.max(from,to))
  return b-a<.0001?null:[a,b]
}
export function loopedPosition(p,limits){
  if(!limits)return p
  const [a,b]=limits
  return p<a?a:p>=b?a+((p-a)%(b-a)):p
}
// All clip positions and A/B boundaries are fractions of the edited take.
// Rate edits therefore preserve a selection. No DOM reads per particle.
function timelineTemplate(btn){
  const control=(name,glyph,title,id='',cls='')=>btn(name,icon(glyph),title,cls,id?'id="'+id+'"':'')
  return `<section id="score" class="paper" aria-label="${th('timeline.timelineAndPlayback')}">`+
    '<div class="transport"><div class="shuttle">'+
    control('restart','restart',t('timeline.restartR'),'restart')+
    control('frameBack','backFrame',t('timeline.previousFrame'))+
    control('toggle','pause',t('navigation.pauseSpace'),'toggle','green')+
    control('frameNext','nextFrame',t('timeline.nextFrame'))+
    control('repeat','repeat',t('timeline.repeat'),'repeat')+
    btn('speed','1×'+icon('chevron'),t('timeline.playbackSpeed'),'','id="speed"')+'</div>'+
    '<div class="readout"><b id="stampNow"></b><i>/</i><span id="stampEnd"></span>'+durationField()+'</div>'+
    '<div class="live"><button type="button" id="phaseName" data-act="phases"></button><span id="liveDetail"></span></div>'+
    '<div class="rangeTools">'+
    btn('markIn','A',t('timeline.setRangeStartI'),'point','id="inPoint"')+
    btn('markOut','B',t('timeline.setRangeEndO'),'point','id="outPoint"')+
    btn('rangeLoop',icon('loopRange')+`<span>${th('timeline.phase')}</span>`,t('timeline.loopThisPhaseOrTheAB'),'','id="rangeLoop"')+
    control('rangeClear','close',t('timeline.clearSelection'),'clearRegion')+'</div>'+
    '<div class="scaleTools">'+control('zoomLess','minus',t('timeline.zoomOut'),'zoomLess')+
    btn('zoomAll','100%',t('timeline.fitEntireCycle'),'','id="zoomAll"')+control('zoomMore','plus',t('timeline.zoomIn'),'zoomMore')+
    btn('nleMode',icon('tracks')+`<span>${th('guide.sequencer')}</span>`,t('timeline.toggleMultiTrackNleSequencer'),'','id="nleToggle" aria-pressed="false"')+
    btn('foldTime',`<span>${th('timeline.tracks')}</span>`+icon('chevron'),t('timeline.showOrHideTracksT'),'','id="foldTime"')+'</div></div>'+
    '<div class="timelineBody"><div class="labels">'+
    `<button data-act="zoomAll" id="timeUnits">${th('timeline.seconds')}</button>`+
    `<button id="phaseReset" data-act="resetTiming" title="${th('timeline.dragBoundariesInTheEffectRowTo')}">`+icon('layers')+`${th('common.effect')}</button><span>`+icon('film')+`${th('common.camera')}</span>`+
    '<span class="contactLabel">'+icon('pulse')+`${th('filters.contact')}</span>`+impactLabels()+'</div>'+
    `<div id="lanes"><div id="roll"><div id="ruler"></div><input id="scrub" aria-label="${th('timeline.animationPlayhead')}" type="range" min="0" max="6" step=".001">`+
    '<div id="effectsLane" class="slotRow"></div><div id="cameraLane" class="slotRow"></div>'+
    `<div id="hitLane"><div id="marks"></div><button type="button" id="impactCue" title="${th('timeline.seekToImpact')}"></button></div>`+
    impactGraph()+'<div id="selection" hidden></div><i id="cursor"></i></div></div></div>'+
    '<div id="nleHost" hidden></div></section>'
}

// Read layout once after changing the roll. Ruler updates invalidate it.
function configureZoom(el,view,keepOffset){
  const width=view*100+'%',caption=width
  if(el.roll.style.width!==width)el.roll.style.width=width
  if(el.zoomAll.textContent!==caption)el.zoomAll.textContent=caption
  if(el.zoomLess.disabled!==(view===1))el.zoomLess.disabled=view===1
  if(el.zoomMore.disabled!==(view===8))el.zoomMore.disabled=view===8
  const viewport=el.lanes.clientWidth
  const target=Math.max(0,(view*Number(el.scrub.value)/Number(el.scrub.max)-.36)*viewport)
  const scroll=!keepOffset&&el.lanes.scrollLeft!==target
  renderTicks(el,view,viewport)
  return scroll?target:null
}

export function createTimeline({hud,btn,esc,state,seek,play,notify,retime=undefined,change=undefined,
  sequencer=null,syncLaneScroll=true}){
  let root,el,source,language,lanes={phases:[],shots:[],strikes:[]},last=-1,view=1,compact=true,nle=false
  let combat=null,prior=null,autoFold=false
  const smallWindow=()=>Boolean(globalThis.matchMedia?.('(max-width:760px), (max-height:540px)').matches)
  function resize(){
    if(!el)return
    if(combat&&autoFold&&compact!==smallWindow()){
      compact=!compact
      layout()
      zoom(view)
    }
    renderTicks(el,view)
  }
  let updateControls,documentView=false,composition=null
  let a=null,b=null,region=null,follow=true,drag=false
  const find=q=>root.querySelector(q)
  const template=()=>timelineTemplate(btn)
  function connect(){
    root=hud.querySelector('#score');language=null
    updateControls=bindTimelineControls(root,{change,seek,notify})
    el=Object.fromEntries(['scrub','toggle','repeat','roll','lanes','ruler','selection','phaseName','liveDetail','cameraLane','effectsLane','marks','stampEnd','stampNow','rangeLoop','inPoint','outPoint','zoomAll','zoomLess','zoomMore','clearRegion','foldTime','nleToggle','nleHost'].map(key=>[key,find('#'+key)]))
    if(sequencer&&el.nleHost)sequencer.mount(el.nleHost)
    el.scrub.oninput=e=>{drag=true;seek(Number(e.target.value))}
    el.scrub.onchange=()=>{drag=false}
    el.lanes.onwheel=e=>{
      if(!e.ctrlKey&&!e.metaKey&&view===1)return
      e.preventDefault()
      if(e.ctrlKey||e.metaKey)zoom(e.deltaY<0?view*2:view/2)
      else{follow=false;el.lanes.scrollLeft+=e.deltaY||e.deltaX}
    }
    el.lanes.onpointerdown=e=>{if(e.target!==el.scrub)follow=false}
    layout()
  }
  function controls(){
    updateControls(el,{source,documentView,combat,compact,nle,composition})
  }
  function layout(){
    root.classList.toggle('collapsed',compact)
    root.classList.toggle('nleActive',!compact&&nle)
    document.body.classList.toggle('compactTime',compact)
    document.body.classList.toggle('nleTime',!compact&&nle)
    el.foldTime.setAttribute('aria-expanded',String(!compact))
    el.nleToggle?.setAttribute('aria-pressed',String(nle))
    if(el.nleHost)el.nleHost.hidden=compact||!nle||!!combat
    controls()
  }
  function zoom(x,keepOffset=false){
    view=Math.max(1,Math.min(8,x))
    const target=configureZoom(el,view,keepOffset)
    follow=true
    if(target!==null)el.lanes.scrollLeft=target
  }
  const selection=()=>renderSelection(el,a,b,region)
  function clear(){
    a=b=region=null;selection()
  }
  function setCombat(plan,config?){
    if(!plan&&!combat)return
    const total=combat?.duration
    combat?.dispose()
    combat=null
    source=null
    last=-1
    drag=false
    root.classList.toggle('combatScore',!!plan)
    if(!plan){
      compact=prior.compact;nle=prior.nle;view=prior.view
      a=prior.a;b=prior.b;region=prior.region
      el.nleToggle.title=prior.title
      el.nleToggle.setAttribute('aria-label',prior.title)
      el.phaseName.setAttribute('data-act','phases')
      el.phaseName.removeAttribute('title')
      el.phaseName.onclick=null
      el.scrub.max=prior.max
      el.scrub.value=prior.value
      lanes={phases:[],shots:[],strikes:[]}
      layout();zoom(view);selection()
      el.lanes.scrollLeft=prior.scroll
      follow=prior.follow
      prior=null
      return
    }
    if(!prior){
      prior={compact,nle,view,a,b,region,follow,scroll:el.lanes.scrollLeft,
        max:el.scrub.max,value:el.scrub.value,title:el.nleToggle.title}
      autoFold=true
      compact=smallWindow()
      nle=false;view=1
      el.phaseName.removeAttribute('data-act')
      el.phaseName.title=t('timeline.jumpToTheBeginningOfThisPhase')
      el.phaseName.onclick=()=>seek(lanes.phases[Math.max(last,0)].start*combat.duration)
      el.nleToggle.title=t('timeline.showIndividualOpponentTracks')
      el.nleToggle.setAttribute('aria-label',el.nleToggle.title)
    }
    if(total!==plan.duration){a=b=region=null;el.scrub.value='0'}
    combat=mountCombatTracks(root,plan,config,esc,seek)
    lanes={phases:combat.phases,shots:combat.phases,strikes:[]}
    el.scrub.max=String(plan.duration)
    el.stampEnd.textContent=timecode(plan.duration)
    layout();zoom(view);selection()
  }
  // Combat owns its live tracks. Refresh only the fixed transport controls
  // so a translation never replaces a playing clip or changes its position.
  function localizeCombat(){
    if(!combat)return
    const copy=document.createElement('template')
    copy.innerHTML=template()
    const fresh=copy.content.querySelector('#score')
    root.setAttribute('aria-label',fresh.getAttribute('aria-label'))
    for(const node of fresh.querySelectorAll<HTMLElement>('.transport [data-act], #scrub, #impactCue')){
      const target=node.id?find('#'+node.id):find('[data-act="'+node.dataset.act+'"]')
      if(!target)continue
      for(const field of ['title','aria-label']){
        if(node.hasAttribute(field))target.setAttribute(field,node.getAttribute(field))
      }
    }
    prior.title=el.nleToggle.title
    el.nleToggle.title=t('timeline.showIndividualOpponentTracks')
    el.nleToggle.setAttribute('aria-label',el.nleToggle.title)
    el.phaseName.title=t('timeline.jumpToTheBeginningOfThisPhase')
    find('#timeUnits').textContent=t('timeline.seconds')
    el.foldTime.querySelector('span').textContent=t('timeline.tracks')
    el.stampEnd.textContent=timecode(combat.duration)
    last=-1
    const running=combat.mode==='pause',repeat=combat.repeat
    combat.mode=combat.repeat=null
    sync({repeat},Number(el.scrub.value),combat.duration,running)
    resize()
    selection()
  }
  function rebuild(s,total,doc=null,scene=null){
    if(combat)return lanes.phases.map(p=>[p.start,p.title])
    const nextDoc=doc?.level==='composition'?doc:null
    const same=source===s&&language===lang&&Number(el.scrub.max)===total&&documentView===!!doc&&composition===nextDoc
    composition=nextDoc
    if(!same){
      const cut=source&&source.id!==s.id
      // The compact 1x ruler fills its fixed lane. Its viewport changes on
      // resize or a layout switch, both of which already remeasure the lane.
      const keepWidth=cut&&compact&&view===1&&!nle&&!documentView&&!doc&&!hud.hidden&&el.viewport>0
      if(cut){a=b=region=null;view=1;follow=true}
      source=s;language=lang;last=-1;documentView=!!doc
      lanes=renderLanes(el,{s,total,doc,scene,composition,btn,esc})
      el.scrub.max=String(total);el.stampEnd.textContent=timecode(total)
      controls()
      bindLaneControls(root,el,{s,doc,composition,phases:lanes.phases,total,change,seek,retime})
      if(keepWidth)renderTicks(el,1,el.viewport)
      else zoom(view,view>1)
      selection()
    }
    return lanes.phases.map(p=>[p.start,p.title])
  }
  function sync(s,seconds,total,running){
    if(!lanes.phases.length)return
    last=syncPlayback(el,lanes,{s,seconds,total,running,combat,composition,last})
    if(view>1&&running&&!drag&&follow){
      const p=clamp(seconds/total)
      const width=el.lanes.clientWidth,left=el.lanes.scrollLeft,x=width*view*p
      if(x>left+.9*width||x<left)el.lanes.scrollLeft=Math.max(0,x-.1*width)
    }
    if(!combat&&sequencer){
      if(syncLaneScroll)sequencer.sync(seconds,total,view,el.lanes.scrollLeft)
      else sequencer.sync(seconds,total,view)
    }
  }
  function action(cmd){
    const s=state(),total=+el.scrub.max,p=+el.scrub.value/total
    if(cmd==='foldTime'){
      const previous=root.getBoundingClientRect().height
      autoFold=false
      compact=!compact
      layout()
      zoom(view)
      if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        const offset=root.getBoundingClientRect().height-previous
        root.animate?.([{translate:'0 '+offset+'px'},{translate:'0 0'}],{duration:175,easing:'ease-out'})
      }
    }else if(cmd==='nleMode'){
      autoFold=false
      nle=!nle
      if(nle&&compact)compact=false
      layout()
      zoom(view)
    }else if(cmd==='zoomAll'||cmd==='zoomLess'||cmd==='zoomMore')zoom(cmd==='zoomAll'?1:view*(cmd==='zoomLess'?.5:2))
    else if(cmd==='rangeClear')clear()
    else if(cmd==='markIn'||cmd==='markOut'){
      region=null
      if(cmd==='markIn'){a=p;if(b!=null&&b<=a)b=null}
      else{b=p;if(a!=null&&a>=b)a=null}
      selection()
      notify((cmd==='markIn'?'A':'B')+' · '+timecode(total*p))
    }else if(cmd==='rangeLoop'){
      if(!combat&&s.shieldMode==='still'){notify(t('timeline.activateShieldMotionFirst'));return}
      if(region){clear();return}
      const ph=lanes.phases[Math.max(last,0)]
      if(a==null&&b==null){a=combat?ph.start:visibleStart(s,ph.start);b=combat?ph.end:visibleStart(s,ph.end)}
      region=timeWindow(a??0,b??1)
      if(!region){clear();notify(t('timeline.chooseALongerRange'));return}
      a=region[0];b=region[1];selection();follow=true
      play(total*a)
    }
  }
  return {template,connect,rebuild,setCombat,localizeCombat,sync,action,clear,follow(){follow=true},
    loopWindow(at){a=at[0];b=at[1];region=[a,b];selection();follow=true},
    setNle(enabled,{expand=false}={}){nle=Boolean(enabled);if(expand&&compact)compact=false;if(root){layout();zoom(view)}},
    get nle(){return nle},
    get compact(){return compact},
    at:n=>lanes.phases[n],shotAt:n=>lanes.shots[n]?.start??0,get range(){return region},get selection(){return a==null&&b==null?null:timeWindow(a??0,b??1)},resize}
}
