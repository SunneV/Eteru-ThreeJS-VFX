import {cueText} from '../i18n/catalogText.js'
import {t} from '../i18n/runtime.js'
import {unit as unitText} from './units.js'
import {escapeHtml as esc,isHexColor,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'
import {sameData} from './editorData.js'
import {clamp,layerLimit,spanOf} from './trackEdits.js'

export const seconds=x=>x.toFixed(2)+unitText(' s')
export const pct=v=>(clamp(v,0,1)*100).toFixed(4)+'%'
const tickSteps=[1,2,2.5,5,10]
const beatColor=color=>isHexColor(color)?color:'#f59e0b'

function rowHeader(row,editable,count){
  const button=(action,text,title,on?,disabled=false)=>
    `<button type="button" class="nleTiny ${on?'on':''}" data-nle="${action}:${esc(row.id)}" title="${title}" aria-label="${title}"${on==null?'':` aria-pressed="${on}"`}${disabled?' disabled':''}>${text}</button>`
  const id=esc(row.targetName)
  const grip=editable?`<button type="button" class="nleGrip" data-nle="order:${id}" data-nle-drag="order" data-layer-as="${id}" title="${th('timeline.dragToReorderUpOrDown')}" aria-label="Reorder ${id}"></button>`:''
  const label=editable?`<button type="button" class="nleRowSelect" data-nle="select:${id}" title="Select ${id}">${esc(row.label)}</button>`:
    `<span class="nleRowLabel" title="${esc(row.label)}">${esc(row.label)}</span>`
  const visibility=hidden=>button('mute',icon(hidden?'hiddenEye':'eye'),hidden?t('timeline.showTrack'):t('timeline.hideTrack'),hidden)
  const toggles=row.cue?`<span class="nleMS">${visibility(row.muted)}${button('dup',icon('copy'),t('timeline.cloneCue'))}${button('del','×',t('timeline.deleteCue'))}</span>`:row.canMute?`<span class="nleMS">
    ${editable?visibility(row.ownMute):button('mute','M',t('timeline.muteTrack'),row.ownMute)}
    ${button('solo','S',t('timeline.soloTrack'),row.solo)}
    ${editable?button('lock','L',t('timeline.lockPalette'),row.lockedColor)+button('dup',icon('copy'),t('timeline.cloneThisTrackOnly'),null,count>=layerLimit)+button('del','×',t('timeline.deleteTrack'),null):''}</span>`:''
  return `<div class="nleHeadRow" data-row-id="${esc(row.id)}" style="--track-color:${row.color}">
    ${grip}<i class="nleCatDot"></i>${label}
    ${row.badge?`<span class="nleBadge ${esc(row.badge.toLowerCase())}">${esc(row.badge)}</span>`:''}
    ${toggles}</div>`
}

const handles=()=>[
  ['trimL','nleTrim nleTrimL',t('timeline.trimStartAltToChangeSpeed')],
  ['trimR','nleTrim nleTrimR',t('timeline.trimEndAltToChangeSpeed')],
  ['fadeIn','nleFadeHandle nleFadeL',t('timeline.adjustFadeIn')],
  ['fadeOut','nleFadeHandle nleFadeR',t('timeline.adjustFadeOut')]
]
function rowLane(row,editable,duration){
  const as=esc(row.targetName)
  const target=row.cue?'':'data-layer-as="'+as+'"'
  const grips=editable||row.cue?(row.cue?handles().slice(0,2):handles()).map(([op,cls,label])=>
    `<i class="${cls}" data-nle-drag="${op}" ${target} title="${row.cue?label.split(' · ')[0]:label}"></i>`).join(''):''
  const clips=row.clips.map((c,i)=>{
    const attrs=editable||row.cue?`data-nle-drag="move" ${target}`:''
    const hint=row.cue?` ${t('timeline.dragToMoveDragEdgesToTrim')}`:editable?` ${t('timeline.dragToMoveShiftBypassesSnappingAlt')}`:''
    const title=`${esc(c.label)} · ${seconds(c.start*duration)} – ${seconds(c.end*duration)}${hint}`
    return `<button type="button" class="nleClip ${editable||row.cue?'editable':''}" data-nle="clip:${esc(row.id)}:${i}" ${attrs}
      style="left:${pct(c.start)};width:${pct(c.end-c.start)};--fade-in:${pct(row.fadeIn||0)};--fade-out:${pct(row.fadeOut||0)}"
      title="${title}">${grips}<span>${esc(c.label)}</span></button>`
  }).join('')
  const keys=row.events.map(event=>`<button type="button" class="nleDiamond" data-nle="seek:${esc(event.at)}"
    style="left:${pct(event.at)};--diamond-color:${event.color}" title="${esc(event.label)} · ${seconds(event.at*duration)}"></button>`).join('')
  return `<div class="nleLaneRow ${row.muted?'muted':''}" data-row-id="${esc(row.id)}" style="--track-color:${row.color}">${clips}${keys}</div>`
}

function trackMarkup(rows,doc,duration,canAdd){
  const layers=doc?.level==='composition'?doc.layers:null
  const beats=layers?doc.beats??[]:[]
  const add=layers&&canAdd?`<button type="button" class="nleTiny nleAddBtn" data-nle="addLayer" title="${th('timeline.addALayerB')}" ${layers.length>=layerLimit?'disabled':''}>${th('timeline.layer')}</button>`:''
  const markers=beats.map(b=>{
    const col=beatColor(b.color)
    const label=esc(cueText(b.label||b.id))
    return `<button type="button" class="nleBeatPin" data-nle-beat="${esc(b.id)}" style="left:${pct(b.at)};--pin-x:${b.at*100}cqw;--beat-col:${col}"
      title="${label} · ${seconds(b.at*duration)} · Drag anchored layers">◆<b>${label}</b></button>`
  }).join('')
  const guides=beats.map(b=>`<i class="nleBeatGuide" style="left:${pct(b.at)};--beat-col:${beatColor(b.color)}" aria-hidden="true"></i>`).join('')
  return `<div class="nleGrid ${layers?'layerTracks':''} ${beats.length?'hasBeats':''}">
    <div class="nleHeaders"><div class="nleRulerHead"><span>${th('timeline.tracks')} <b>${rows.length}</b></span>${add}</div>
    ${rows.map(r=>rowHeader(r,!!layers&&r.editable,layers?.length)).join('')}</div>
    <div class="nleTrackScroll"><div class="nleTrackCanvas">
      <div class="nleRuler" title="${th('timeline.dragToScrub')}"><div class="nleTicks"></div>${markers}</div>
      ${guides}<div class="nlePlayhead" aria-hidden="true"></div>
      ${layers&&!rows.length?`<button class="crEmptyLane" data-nle="addLayer">${th('timeline.dropAPresetBlockOrPartHere')}</button>`:''}
      ${rows.map(r=>rowLane(r,!!layers&&r.editable,duration)).join('')}
    </div></div><output class="nleFeedback" hidden></output>
  </div>`
}

export function ticks(ui,duration,width=ui.canvas.clientWidth||0){
  if(width===ui.rulerWidth)return
  ui.rulerWidth=width
  const unit=duration/Math.max(2,Math.floor(width/65))
  const scale=10**Math.floor(Math.log10(unit))
  const step=tickSteps.find(n=>n*scale>=unit)*scale
  let html=''
  for(let i=0;i*step<duration;i++){
    const left=i*step/duration
    if(left>.975)break
    html+=`<span style="left:${pct(left)}">${+(i*step).toFixed(3)}${unitText('s')}</span>`
  }
  ui.canvas.style.setProperty('--tick',step/duration*100+'%')
  ui.ruler.querySelector('.nleTicks').innerHTML=html
}

function indexRows(ui,rows){
  const {heads,lanes}=ui
  ui.byId.clear()
  ui.byName.clear()
  ui.cueClips.length=0
  ui.events=[]
  for(const el of ui.canvas.querySelectorAll('.nleDiamond')){
    ui.events.push({el,at:Number(el.dataset.nle.slice(5)),lit:el.classList.contains('firing')})
  }
  rows.forEach((r,i)=>{
    ui.byId.set(r.id,r)
    if(r.cue)ui.cueClips.push({...r.cue,el:lanes[i].querySelector('.nleClip')})
    if(r.category!=='layer')return
    ui.byName.set(r.targetName,{head:heads[i],lane:lanes[i],select:heads[i].querySelector('.nleRowSelect'),
      clip:lanes[i].querySelector('.nleClip')})
  })
}

// Keep unrelated controls, scroll positions and the ruler alive for a
// localized edit. Full reorders and bulk edits use the single-parse path.
export function patchTracks(host,ui,{rows,list,doc,duration}){
  if(rows.length!==list.length||ui.layerCount!==doc?.layers?.length)return false
  const dirty=[]
  for(let i=0;i<rows.length;i++){
    if(rows[i].id!==list[i].id)return false
    if(!sameData(rows[i],list[i]))dirty.push(i)
  }
  if(!dirty.length)return true
  if(dirty.length>Math.max(1,rows.length/3))return false
  const focus=host.ownerDocument?.activeElement
  const action=focus&&host.contains(focus)?focus.dataset.nle:null
  const fragment=host.ownerDocument.createElement('template')
  for(const index of dirty){
    const row=list[index],editable=doc?.level==='composition'&&row.editable
    fragment.innerHTML=rowHeader(row,editable,ui.layerCount)+rowLane(row,editable,duration)
    const head=fragment.content.firstElementChild
    const lane=fragment.content.lastElementChild
    ui.heads[index].replaceWith(head)
    ui.lanes[index].replaceWith(lane)
    ui.heads[index]=head
    ui.lanes[index]=lane
  }
  indexRows(ui,list)
  if(action&&!host.contains(focus)){
    for(const element of host.querySelectorAll('[data-nle]')){
      if(element.dataset.nle===action){element.focus({preventScroll:true});break}
    }
  }
  return true
}

export function renderTracks(host,previous,{rows,doc,duration,onAddLayer,zoom,playhead}){
  // A hidden track panel has no layout box. Keep constructing its controls
  // and playhead at the original edit time without forcing a layout pass.
  const visible=!host.hidden
  const prior=visible?previous:null
  const x=prior?.scroller.scrollLeft??0,y=prior?.scroller.scrollTop??0
  if(previous)previous.headers.onscroll=previous.scroller.onscroll=null
  const focus=host.ownerDocument?.activeElement
  const action=focus&&host.contains(focus)?focus.dataset.nle:null
  host.innerHTML=trackMarkup(rows,doc,duration,onAddLayer)
  const find=q=>host.querySelector(q)
  const all=q=>Array.from<HTMLElement>(host.querySelectorAll(q))
  const baseUi={
    scroller:find('.nleTrackScroll'),headers:find('.nleHeaders'),canvas:find('.nleTrackCanvas'),
    ruler:find('.nleRuler'),line:find('.nlePlayhead'),feedback:find('.nleFeedback'),
    pins:all('.nleBeatPin'),guides:all('.nleBeatGuide'),byName:new Map(),byId:new Map(),cueClips:[],
    heads:all('.nleHeadRow'),lanes:all('.nleLaneRow'),layerCount:doc?.layers?.length
  }
  const ui:typeof baseUi & {rulerWidth?:number}=baseUi
  indexRows(ui,rows)
  const {headers,scroller}=ui
  const pair=(a,b)=>a.onscroll=()=>{if(b.scrollTop!==a.scrollTop)b.scrollTop=a.scrollTop}
  pair(headers,scroller);pair(scroller,headers)
  ui.canvas.style.width=zoom*100+'%'
  ui.line.style.left=pct(playhead)
  if(visible){
    scroller.scrollLeft=x
    scroller.scrollTop=headers.scrollTop=y
  }
  if(action)all('[data-nle]').find(el=>el.dataset.nle===action)?.focus({preventScroll:true})
  ui.rulerWidth=-1
  ticks(ui,duration,visible?ui.canvas.clientWidth||0:0)
  return ui
}

export function updateClips(ui,draft){
  for(const {key,index,el} of ui.cueClips){
    const [a,b]=draft[key][index].at
    el.style.left=pct(a)
    el.style.width=pct(b-a)
  }
  for(const layer of draft.layers){
    const clip=ui.byName.get(layer.as)?.clip
    if(!clip)continue
    const [a,b]=spanOf(layer)
    clip.style.left=pct(a)
    clip.style.width=pct(b-a)
    clip.style.setProperty('--fade-in',pct(layer.envelope?.fadeIn??0))
    clip.style.setProperty('--fade-out',pct(layer.envelope?.fadeOut??0))
  }
  draft.beats?.forEach((beat,i)=>{
    ui.pins[i].style.left=ui.guides[i].style.left=pct(beat.at)
    ui.pins[i].style.setProperty('--pin-x',beat.at*100+'cqw')
  })
}
