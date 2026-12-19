import {duplicateTrack as duplicate} from '../core/creativeGroups.js'
import {cues,editCue,moveMarker} from './creativeCues.js'
import {icon} from './icons.js'

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const pct=v=>(clamp(v,0,1)*100).toFixed(4)+'%'
const TRACK_PALETTE=['#f59e0b','#38d9ff','#a855f7','#34d399','#f43f5e','#eab308','#2dd4bf','#fb923c']

export function buildTrackRows(doc,schedule=null){
  const d=doc??{level:'effect',name:'Effect',duration:4}
  const duration=Math.max(1e-4,schedule?.duration??d.duration??4)
  const rows=[]

  if(d.stage||d.fields?.length){
    const clips=[]
    if(d.stage?.preset)clips.push({id:'stage:preset',label:'Stage · '+d.stage.preset,start:0,end:1,kind:'stage'})
    for(const [i,f] of (d.fields??[]).entries()){
      const [a,b]=f.at??[0,1]
      clips.push({id:`field:${i}`,label:`${f.as||f.type} (${f.type})`,start:a,end:b,kind:'field'})
    }
    rows.push({
      id:'track:stage',
      label:'Stage & Fields',
      category:'stage',
      color:'#38d9ff',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips,
      events:[]
    })
  }

  if(d.level==='scene'){
    const rawActors=d.actors??[]
    const hasSolo=rawActors.some(a=>a.solo)
    const schedEvents=schedule?.events??[]
    for(const a of rawActors){
      const [a0,a1]=a.at??[0,1]
      const muted=Boolean(a.mute)||(hasSolo&&!a.solo)
      const clips=[]
      if(a.rig?.motions?.length){
        for(const [mi,m] of a.rig.motions.entries()){
          clips.push({id:`motion:${a.as}:${mi}`,label:m.clip,start:m.at[0],end:m.at[1],kind:'motion'})
        }
      }else if(a.spawn){
        clips.push({id:`spawn:${a.as}`,label:`${a.as} ×${a.spawn.count??1} (${a.spawn.pattern||'fan'})`,start:a0,end:a1,kind:'spawn'})
      }else{
        clips.push({id:`actor:${a.as}`,label:a.as,start:a0,end:a1,kind:'actor'})
      }
      const events=schedEvents
        .filter(ev=>ev.actor===a.as)
        .map(ev=>({
          at:ev.at,
          t:ev.t??+(ev.at*duration).toFixed(3),
          type:ev.type,
          label:`${a.as}.${ev.type}`,
          color:ev.type==='break'?'#ef4444':ev.type==='launch'?'#f59e0b':'#fb923c'
        }))
      rows.push({
        id:'actor:'+a.as,
        targetName:a.as,
        label:a.as,
        category:a.rig?'rig':a.spawn?'spawner':'actor',
        color:a.rig?'#a855f7':a.spawn?'#f59e0b':'#34d399',
        at:[a0,a1],
        muted,
        ownMute:Boolean(a.mute),
        solo:Boolean(a.solo),
        canMute:true,
        editable:false,
        clips,
        events
      })
    }

    if(d.links?.length||d.outcome||schedule?.outcome){
      const outcome=schedule?.outcome??d.outcome??{}
      const result=String(outcome.result||'protect').toUpperCase()
      const clips=[]
      for(const [li,lk] of (d.links??[]).entries()){
        const fired=(schedule?.linksFired??[]).filter(f=>f.linkIndex===li)
        const at=fired[0]?.at??0.5
        clips.push({id:`link:${li}`,label:`${lk.on} → ${lk.do||'spawn'}`,start:Math.max(0,at-0.02),end:Math.min(1,at+0.06),kind:'link'})
      }
      const linkEvents=(schedule?.linksFired??[]).map(lf=>({
        at:lf.at,
        t:lf.t??+(lf.at*duration).toFixed(3),
        type:lf.spawn?'spawn':'link',
        label:`${lf.on} → ${lf.do||'spawn'}`,
        color:lf.spawn?'#a855f7':'#f97316'
      }))
      if(outcome.breakNorm!=null){
        linkEvents.push({
          at:outcome.breakNorm,
          t:outcome.breakAt??+(outcome.breakNorm*duration).toFixed(3),
          type:'break',
          label:`${outcome.barrier||'barrier'} BREAK`,
          color:'#ef4444'
        })
      }
      rows.push({
        id:'track:links',
        label:'Links & Outcome',
        category:'links',
        color:result==='BREAK'?'#ef4444':'#10b981',
        badge:outcome.rule==='integrity'?result:null,
        at:[0,1],
        muted:false,
        solo:false,
        canMute:false,
        editable:false,
        clips,
        events:linkEvents
      })
    }
  }else if(d.level==='composition'){
    const rawLayers=d.layers??[]
    const hasSolo=rawLayers.some(l=>l.solo)
    for(const [idx,l] of rawLayers.entries()){
      const [a0,a1]=l.at??[0,1]
      const muted=Boolean(l.mute)||(hasSolo&&!l.solo)
      const rendererName=l.effect?.render?.kind||l.from||l.use||'layer'
      const renderer=rendererName.replace(/^blk-/,'')
      const subEvents=(l.effect?.events??[]).map(ev=>{
        const mapped=a0+(ev.at/(l.speed||1))*(a1-a0)
        return {
          at:mapped,
          t:+(mapped*duration).toFixed(3),
          type:ev.type,
          label:`${l.as}.${ev.type}`,
          color:'#fb923c'
        }
      })
      const arrayBadge=(l.array?.count??1)>1?` ×${l.array.count}`:''
      const motionBadge=l.motion?.mode&&l.motion.mode!=='static'?` · ${l.motion.mode}`:''
      const beatBadge=l.beatAnchor?` ⚓${l.beatAnchor}`:''
      rows.push({
        id:'layer:'+l.as,
        targetName:l.as,
        label:l.as,
        category:'layer',
        trackType:l.mod?'mod':'layer',
        color:l.mod?'#38d9ff':TRACK_PALETTE[idx%TRACK_PALETTE.length],
        at:[a0,a1],
        muted,
        ownMute:Boolean(l.mute),
        solo:Boolean(l.solo),
        lockedColor:l.colorRole==='locked',
        canMute:true,
        editable:!l.mod,
        fadeIn:l.envelope?.fadeIn??0,
        fadeOut:l.envelope?.fadeOut??0,
        clips:[{
          id:'layer:'+l.as,
          label:`${l.group?l.group+' / ':''}${l.as}${renderer===l.as||l.group?'':' ('+renderer+')'}${arrayBadge}${motionBadge}${beatBadge}`,
          start:a0,
          end:a1,
          kind:l.mod?'mod':'layer'
        }],
        events:subEvents
      })
    }
  }else{
    rows.push({
      id:'layer:'+(d.name||'effect'),
      targetName:d.name||'effect',
      label:d.name||'Effect',
      category:'layer',
      color:'#f59e0b',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips:[{id:'effect:main',label:d.render?.kind||'effect',start:0,end:1,kind:'layer'}],
      events:(d.events??[]).map(ev=>({at:ev.at,t:+(ev.at*duration).toFixed(3),type:ev.type,label:ev.type,color:'#fb923c'}))
    })
  }

  const shots=d.shots??schedule?.shots??[]
  if(shots.length){
    rows.push({
      id:'track:camera',
      label:'Camera Shots',
      category:'camera',
      color:'#2dd4bf',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips:shots.map((sh,i)=>({id:`shot:${i}`,label:sh.as||`Shot ${i+1} (${sh.fov??38}°)`,start:sh.at[0],end:sh.at[1],kind:'camera'})),
      events:[]
    })
  }

  if(d.level==='composition'){
    for(const cue of cues(d)){
      const {id,key,index,label,color,clip}=cue
      rows.push({id:'cue:'+id,category:'cue',cue:{key,index},color,label,at:clip.at,muted:!!clip.mute,
        clips:[{id,label,start:clip.at[0],end:clip.at[1],kind:key}],events:[]})
    }
    return rows
  }
  const warps=(d.timeWarp??[]).filter(w=>w.rate!==1)
  const postFx=d.postFx??schedule?.postFx??[]
  if(warps.length||postFx.length){
    rows.push({
      id:'track:timepost',
      label:'TimeWarp & PostFX',
      category:'post',
      color:'#eab308',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips:[
        ...warps.map((w,i)=>({id:`warp:${i}`,label:w.label||`${w.rate}× warp`,start:w.at[0],end:w.at[1],kind:'warp'})),
        ...postFx.map((pf,i)=>({id:`post:${i}`,label:pf.whiteout?'Whiteout':pf.impactInk?'Impact Ink':pf.bloomSpike?'Bloom':'PostFX',start:pf.at[0],end:pf.at[1],kind:'post'}))
      ],
      events:[]
    })
  }

  return rows
}

const layerType='application/x-eteru-layer'
const layerLimit=64
const round=x=>+x.toFixed(7)
const seconds=x=>x.toFixed(2)+' s'
const beatColor=color=>/^#[0-9a-f]{6}$/i.test(color)?color:'#f59e0b'
const spanOf=layer=>layer.at??[0,1]

// The snap radius is measured in screen pixels. For a move, compare both
// edges to every target, never compare a snapped edge with an unsnapped zero.
function snapDelta(doc,edges,delta,op){
  if(op.free)return delta
  const targets=[0,1,op.playhead]
  for(const beat of doc.beats??[])if(beat.id!==op.beat)targets.push(beat.at)
  for(const layer of doc.layers){
    if(layer.as===op.name||(op.beat&&layer.beatAnchor===op.beat))continue
    targets.push(...spanOf(layer))
  }
  let best=6/op.width,result=delta
  for(const edge of edges)for(const t of targets){
    const shift=t-edge,d=Math.abs(shift-delta)
    if(d<best){result=shift;best=d}
  }
  return result
}

function shiftWindow(layer,delta){
  const [a,b]=spanOf(layer)
  return {...layer,at:[round(a+delta),round(b+delta)]}
}

function moveBeat(doc,op,delta){
  const original=doc.beats.find(b=>b.id===op.beat)
  return moveMarker(doc,op.beat,snapDelta(doc,[original.at],delta,op))
}

function moveClip(doc,op,delta){
  const layers=doc.layers.slice(),i=op.index,layer=layers[i]
  const [a,b]=spanOf(layer),span=b-a
  const minSpan=Math.min(.01/op.duration,span)
  if(op.operation==='move'){
    const shift=clamp(snapDelta(doc,[a,b],delta,op),-a,1-b)
    layers[i]=shiftWindow(layer,shift)
  }else if(op.operation==='trimL'||op.operation==='trimR'){
    const left=op.operation==='trimL',edge=left?a:b
    const t=edge+snapDelta(doc,[edge],delta,op)
    const at=left?[round(clamp(t,0,b-minSpan)),b]:[a,round(clamp(t,a+minSpan,1))]
    if(at[1]<=at[0])return doc
    layers[i]={...layer,at}
    if(op.alt)layers[i].speed=round(clamp((layer.speed??1)*span/(at[1]-at[0]),.001,16))
  }else{
    const sign=op.operation==='fadeIn'?1:-1
    const envelope={...layer.envelope}
    envelope[op.operation]=round(clamp((envelope[op.operation]??0)+sign*delta/span,0,.95))
    layers[i]={...layer,envelope}
  }
  return {...doc,layers}
}

function reorder(doc,from,insertAt){
  const layers=doc.layers.slice()
  const [layer]=layers.splice(from,1)
  layers.splice(insertAt>from?insertAt-1:insertAt,0,layer)
  if(layers[0].mod||layers[from]===layer)return doc
  return {...doc,layers}
}

function moveCue(doc,op,delta){
  const {key,index}=op.cue
  const list=doc[key].slice()
  const clip=list[index]
  const [a,b]=clip.at
  const edge=op.operation==='trimL'?a:b
  const shift=snapDelta(doc,op.operation==='move'?[a,b]:[edge],delta,op)
  const min=Math.min(.01/op.duration,b-a)
  if(op.operation==='move')list[index]=shiftWindow(clip,clamp(shift,-a,1-b))
  else list[index]={...clip,at:op.operation==='trimL'?[round(clamp(a+shift,0,b-min)),b]:[a,round(clamp(b+shift,a+min,1))]}
  return {...doc,[key]:list}
}

function docFromState(s){
  if(!s)return {level:'effect',name:'Effect',duration:4,render:{kind:'classic'}}
  const layers=[{as:s.short||'Main',effect:{level:'effect',render:{kind:s.kind}},at:[0,1],mute:s.main===false}]
  for(const mod of s.mods??[])layers.push({as:mod,mod:true,effect:{level:'effect',render:{kind:mod}},at:[0,1]})
  return {level:layers.length>1?'composition':'effect',name:s.short||'Effect',duration:s.duration||4,layers,render:{kind:s.kind}}
}

function rowHeader(row,editable,count){
  const button=(action,text,title,on,disabled=false)=>
    `<button type="button" class="nleTiny ${on?'on':''}" data-nle="${action}:${esc(row.id)}" title="${title}" aria-label="${title}"${on==null?'':` aria-pressed="${on}"`}${disabled?' disabled':''}>${text}</button>`
  const id=esc(row.targetName)
  const grip=editable?`<button type="button" class="nleGrip" data-nle="order:${id}" data-nle-drag="order" data-layer-as="${id}" title="Drag to reorder · Up or Down" aria-label="Reorder ${id}"></button>`:''
  const label=editable?`<button type="button" class="nleRowSelect" data-nle="select:${id}" title="Select ${id}">${esc(row.label)}</button>`:
    `<span class="nleRowLabel" title="${esc(row.label)}">${esc(row.label)}</span>`
  const visibility=hidden=>button('mute',icon(hidden?'hiddenEye':'eye'),hidden?'Show track':'Hide track',hidden)
  const toggles=row.cue?`<span class="nleMS">${visibility(row.muted)}${button('dup',icon('copy'),'Clone cue')}${button('del','×','Delete cue')}</span>`:row.canMute?`<span class="nleMS">
    ${editable?visibility(row.ownMute):button('mute','M','Mute track',row.ownMute)}
    ${button('solo','S','Solo track',row.solo)}
    ${editable?button('lock','L','Lock palette',row.lockedColor)+button('dup',icon('copy'),'Clone this track only',null,count>=layerLimit)+button('del','×','Delete track',null):''}</span>`:''
  return `<div class="nleHeadRow" data-row-id="${esc(row.id)}" style="--track-color:${row.color}">
    ${grip}<i class="nleCatDot"></i>${label}
    ${row.badge?`<span class="nleBadge ${row.badge.toLowerCase()}">${esc(row.badge)}</span>`:''}
    ${toggles}</div>`
}

const handles=[
  ['trimL','nleTrim nleTrimL','Trim start · Alt to change speed'],
  ['trimR','nleTrim nleTrimR','Trim end · Alt to change speed'],
  ['fadeIn','nleFadeHandle nleFadeL','Adjust fade in'],
  ['fadeOut','nleFadeHandle nleFadeR','Adjust fade out']
]
function rowLane(row,editable,duration){
  const as=esc(row.targetName)
  const target=row.cue?'':'data-layer-as="'+as+'"'
  const grips=editable||row.cue?(row.cue?handles.slice(0,2):handles).map(([op,cls,label])=>
    `<i class="${cls}" data-nle-drag="${op}" ${target} title="${row.cue?label.split(' · ')[0]:label}"></i>`).join(''):''
  const clips=row.clips.map((c,i)=>{
    const attrs=editable||row.cue?`data-nle-drag="move" ${target}`:''
    const hint=row.cue?' · Drag to move · Drag edges to trim · Click to preview':editable?' · Drag to move · Shift bypasses snapping · Alt duplicates · Left / Right nudges by 0.01 s · Double-click to seek':''
    const title=`${esc(c.label)} · ${seconds(c.start*duration)} – ${seconds(c.end*duration)}${hint}`
    return `<button type="button" class="nleClip ${editable||row.cue?'editable':''}" data-nle="clip:${esc(row.id)}:${i}" ${attrs}
      style="left:${pct(c.start)};width:${pct(c.end-c.start)};--fade-in:${pct(row.fadeIn||0)};--fade-out:${pct(row.fadeOut||0)}"
      title="${title}">${grips}<span>${esc(c.label)}</span></button>`
  }).join('')
  const keys=row.events.map(event=>`<button type="button" class="nleDiamond" data-nle="seek:${event.at}"
    style="left:${pct(event.at)};--diamond-color:${event.color}" title="${esc(event.label)} · ${seconds(event.at*duration)}"></button>`).join('')
  return `<div class="nleLaneRow ${row.muted?'muted':''}" data-row-id="${esc(row.id)}" style="--track-color:${row.color}">${clips}${keys}</div>`
}

function trackMarkup(rows,doc,duration,canAdd){
  const layers=doc?.level==='composition'?doc.layers:null
  const beats=layers?doc.beats??[]:[]
  const add=layers&&canAdd?`<button type="button" class="nleTiny nleAddBtn" data-nle="addLayer" title="Add a layer (B)" ${layers.length>=layerLimit?'disabled':''}>+ Layer</button>`:''
  const markers=beats.map(b=>{
    const col=beatColor(b.color)
    const label=esc(b.label||b.id)
    return `<button type="button" class="nleBeatPin" data-nle-beat="${esc(b.id)}" style="left:${pct(b.at)};--pin-x:${b.at*100}cqw;--beat-col:${col}"
      title="${label} · ${seconds(b.at*duration)} · Drag anchored layers">◆<b>${label}</b></button>`
  }).join('')
  const guides=beats.map(b=>`<i class="nleBeatGuide" style="left:${pct(b.at)};--beat-col:${beatColor(b.color)}" aria-hidden="true"></i>`).join('')
  return `<div class="nleGrid ${layers?'layerTracks':''} ${beats.length?'hasBeats':''}">
    <div class="nleHeaders"><div class="nleRulerHead"><span>Tracks <b>${rows.length}</b></span>${add}</div>
    ${rows.map(r=>rowHeader(r,!!layers&&r.editable,layers?.length)).join('')}</div>
    <div class="nleTrackScroll"><div class="nleTrackCanvas">
      <div class="nleRuler" title="Drag to scrub"><div class="nleTicks"></div>${markers}</div>
      ${guides}<div class="nlePlayhead" aria-hidden="true"></div>
      ${layers&&!rows.length?'<button class="crEmptyLane" data-nle="addLayer">Drop a preset, block or part here</button>':''}
      ${rows.map(r=>rowLane(r,!!layers&&r.editable,duration)).join('')}
    </div></div><output class="nleFeedback" hidden></output>
  </div>`
}

export function createSequencer({
  onSeek,onMutateDoc,onPreviewDoc,onToggleStateLayer,onSelectLayer,onHoverLayer,
  onAddLayer,onDropLayer,onDragging,getSelectedLayer
}={}){
  let host,ui,doc,signature,drag=null,hovered=null
  let rows=[],duration=4,playhead=0,zoom=1,selected=null,highlighted=null
  let rulerWidth=0,releaseId=0
  const composition=()=>doc?.level==='composition'
  const findRow=target=>rows.find(r=>r.id===target.closest('[data-row-id]')?.dataset.rowId)
  const fraction=x=>{
    const rect=ui.canvas.getBoundingClientRect()
    return clamp((x-rect.left)/Math.max(1,rect.width),0,1)
  }

  function paintSelection(reveal=false){
    if(!ui)return
    const name=composition()?(getSelectedLayer?.()??selected):null
    if(highlighted===name)return
    highlighted=name
    for(const [as,row] of ui.byName){
      const on=name===as
      row.head.classList.toggle('selected',on)
      row.lane.classList.toggle('selected',on)
      row.select?.setAttribute('aria-pressed',String(on))
      row.clip?.setAttribute('aria-pressed',String(on))
      if(!on||!reveal||!ui.scroller.clientHeight)continue
      const top=row.lane.offsetTop-ui.ruler.offsetHeight
      const bottom=row.lane.offsetTop+row.lane.offsetHeight
      if(top<ui.scroller.scrollTop)ui.scroller.scrollTop=top
      else if(bottom>ui.scroller.scrollTop+ui.scroller.clientHeight)ui.scroller.scrollTop=bottom-ui.scroller.clientHeight
    }
  }
  function select(name){
    if(!name||!composition())return
    if((getSelectedLayer?.()??selected)!==name)onSelectLayer?.(name)
    selected=name
    paintSelection()
  }

  function ticks(){
    const width=ui.canvas.clientWidth||0
    if(width===rulerWidth)return
    rulerWidth=width
    const unit=duration/Math.max(2,Math.floor(width/65))
    const scale=10**Math.floor(Math.log10(unit))
    const step=[1,2,2.5,5,10].find(n=>n*scale>=unit)*scale
    let html=''
    for(let i=0;i*step<duration;i++){
      const left=i*step/duration
      if(left>.975)break
      html+=`<span style="left:${pct(left)}">${+(i*step).toFixed(3)}s</span>`
    }
    ui.canvas.style.setProperty('--tick',step/duration*100+'%')
    ui.ruler.querySelector('.nleTicks').innerHTML=html
  }

  function rebuild(){
    const x=ui?.scroller.scrollLeft??0,y=ui?.scroller.scrollTop??0
    const focus=host.ownerDocument?.activeElement
    const action=focus&&host.contains(focus)?focus.dataset.nle:null
    host.innerHTML=trackMarkup(rows,doc,duration,onAddLayer)
    const find=q=>host.querySelector(q)
    const all=q=>Array.from(host.querySelectorAll(q))
    ui={
      scroller:find('.nleTrackScroll'),headers:find('.nleHeaders'),canvas:find('.nleTrackCanvas'),
      ruler:find('.nleRuler'),line:find('.nlePlayhead'),feedback:find('.nleFeedback'),
      pins:all('.nleBeatPin'),guides:all('.nleBeatGuide'),byName:new Map(),cueClips:[],
      events:all('.nleDiamond').map(el=>({el,at:Number(el.dataset.nle.slice(5)),lit:false}))
    }
    const heads=all('.nleHeadRow'),lanes=all('.nleLaneRow')
    rows.forEach((r,i)=>{
      if(r.cue)ui.cueClips.push({...r.cue,el:lanes[i].querySelector('.nleClip')})
      if(r.category!=='layer')return
      ui.byName.set(r.targetName,{head:heads[i],lane:lanes[i],select:heads[i].querySelector('.nleRowSelect'),
        clip:lanes[i].querySelector('.nleClip')})
    })
    const {headers,scroller}=ui
    const pair=(a,b)=>a.onscroll=()=>{if(b.scrollTop!==a.scrollTop)b.scrollTop=a.scrollTop}
    pair(headers,scroller);pair(scroller,headers)
    ui.canvas.style.width=zoom*100+'%'
    ui.line.style.left=pct(playhead)
    scroller.scrollLeft=x
    scroller.scrollTop=headers.scrollTop=y
    if(action)all('[data-nle]').find(el=>el.dataset.nle===action)?.focus({preventScroll:true})
    rulerWidth=-1
    ticks()
    const changed=highlighted!==(getSelectedLayer?.()??selected)
    highlighted=undefined
    paintSelection(changed)
  }

  // Selection and time are separate from the model. During a gesture the
  // captured host and every handle must survive updates from the 3D preview.
  function setData({doc:source=null,schedule=null,state=null,duration:span}={}){
    if(drag&&drag.operation!=='scrub')return
    doc=source?.raw
    duration=Math.max(.0001,span||schedule?.duration||source?.resolved?.duration||doc?.duration||state?.duration||4)
    const list=buildTrackRows(source?.resolved??doc??docFromState(state),schedule)
    const next=JSON.stringify([duration,doc?.level,doc?.beats,list])
    if(signature===next&&ui){paintSelection(true);return}
    signature=next
    rows=list
    if(host)rebuild()
  }

  function sync(secondsNow,total,viewZoom=1){
    playhead=clamp(secondsNow/Math.max(.0001,total||duration),0,1)
    if(!ui||host.hidden)return
    if(zoom!==viewZoom){
      zoom=viewZoom
      ui.canvas.style.width=zoom*100+'%'
      ui.scroller.scrollLeft=Math.max(0,(zoom*playhead-.35)*ui.scroller.clientWidth)
    }
    ticks()
    paintSelection(true)
    if(ui.drawn!==playhead){ui.line.style.left=pct(playhead);ui.drawn=playhead}
    for(const event of ui.events){
      const lit=Math.abs(playhead-event.at)*duration<.14
      if(lit!==event.lit){event.el.classList.toggle('firing',lit);event.lit=lit}
    }
  }

  function updateClips(draft){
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
  function message(text){
    ui.feedback.hidden=!text
    ui.feedback.textContent=text
  }
  function insertionIndex(y){
    let index=0
    for(const row of ui.byName.values()){
      const box=row.head.getBoundingClientRect()
      if(y<box.top+box.height/2)break
      index++
    }
    return index
  }
  function insertionLine(index){
    const len=doc.layers.length
    doc.layers.forEach((layer,i)=>{
      const row=ui.byName.get(layer.as)
      if(!row)return
      for(const node of [row.head,row.lane]){
        node.classList.toggle('insertBefore',index===i)
        node.classList.toggle('insertAfter',index===len&&i===len-1)
      }
    })
  }
  function commit(next,before,focus){
    const result=onMutateDoc?.(next,before)
    if(!focus)return result
    if(result?.then)return result.then(()=>select(focus))
    select(focus)
  }

  function pointerDown(e){
    if(drag||e.button!==0||!ui)return
    const handle=e.target.closest('[data-nle-drag],[data-nle-beat]')
    const row=findRow(e.target)
    if(!handle&&!e.target.closest('.nleRuler')){
      if(row?.editable&&composition()&&!e.target.closest('button'))select(row.targetName)
      return
    }
    const beat=handle?.dataset.nleBeat
    const operation=beat?'beat':handle?.dataset.nleDrag??'scrub'
    const name=handle?.dataset.layerAs
    if(operation!=='scrub'&&!composition())return
    const index=doc?.layers?.findIndex(l=>l.as===name)
    if(name&&index<0)return
    e.preventDefault();e.stopPropagation()
    const target=handle?.closest('button')??host
    target.setPointerCapture?.(e.pointerId)
    target.focus?.({preventScroll:true})
    drag={operation,beat,name,index,target,id:e.pointerId,x:e.clientX,y:e.clientY,playhead,duration,
      scroll:ui.scroller.scrollLeft,width:Math.max(1,ui.canvas.getBoundingClientRect().width),
      cue:row?.cue,copy:!!name&&operation==='move'&&e.altKey&&doc.layers.length<layerLimit}
    if(operation==='scrub')onSeek?.(fraction(e.clientX)*duration)
    else if(name)select(name)
  }
  function pointerMove(e){
    if(!drag){
      const row=findRow(e.target)
      const name=composition()&&row?.category==='layer'?row.targetName:null
      if(hovered!==name){hovered=name;onHoverLayer?.(name)}
      return
    }
    if(drag.id!==e.pointerId)return
    e.preventDefault()
    if(drag.operation==='scrub'){onSeek?.(fraction(e.clientX)*duration);return}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.before){
      if(Math.abs(drag.operation==='order'?dy:dx)<2)return
      drag.before=structuredClone(doc)
      drag.base=drag.before
      if(drag.copy){
        drag.base=duplicate(drag.before,drag.index)
        drag.name=drag.base.layers[++drag.index].as
        const src=ui.byName.get(drag.base.layers[drag.index-1].as)
        drag.ghost=src.clip.cloneNode(true)
        drag.ghost.classList.add('copyGhost')
        src.lane.appendChild(drag.ghost)
      }
      host.classList.add('dragging')
      ++releaseId
      onDragging?.(true)
    }
    drag.free=e.shiftKey
    drag.alt=e.altKey
    const delta=(dx+ui.scroller.scrollLeft-drag.scroll)/drag.width
    if(drag.operation==='order'){
      const box=ui.scroller.getBoundingClientRect()
      if(e.clientY>box.bottom-18)ui.scroller.scrollTop+=12
      else if(e.clientY<box.top+ui.ruler.offsetHeight+12)ui.scroller.scrollTop-=12
      const dest=insertionIndex(e.clientY)
      insertionLine(dest)
      drag.next=reorder(drag.base,drag.index,dest)
      message('Track '+(drag.next.layers.findIndex(l=>l.as===drag.name)+1)+' · '+drag.name)
      return
    }
    if(drag.cue){
      drag.next=moveCue(drag.base,drag,delta)
      const [a,b]=drag.next[drag.cue.key][drag.cue.index].at
      message(seconds(a*duration)+' – '+seconds(b*duration)+' · '+seconds((b-a)*duration))
    }else if(drag.operation==='beat'){
      drag.next=moveBeat(drag.base,drag,delta)
      const beat=drag.next.beats.find(b=>b.id===drag.beat)
      message((beat.label||beat.id)+' · '+seconds(beat.at*duration))
    }else{
      drag.next=moveClip(drag.base,drag,delta)
      const layer=drag.next.layers[drag.index]
      const [a,b]=spanOf(layer)
      if(drag.ghost)drag.ghost.style.left=pct(a)
      const fade=drag.operation.startsWith('fade')
      message((drag.copy?'Copy · ':'')+(fade?seconds(layer.envelope[drag.operation]*(b-a)*duration):
        seconds(a*duration)+' – '+seconds(b*duration)+' · '+seconds((b-a)*duration)))
    }
    updateClips(drag.next)
    onPreviewDoc?.(drag.next)
  }
  function finish(e,cancel=false){
    if(!drag||(e&&drag.id!==e.pointerId))return
    const op=drag
    drag=null
    if(op.target.hasPointerCapture?.(op.id))op.target.releasePointerCapture(op.id)
    if(!op.before)return
    host.classList.remove('dragging')
    op.ghost?.remove()
    message('')
    if(op.operation==='order')insertionLine(-1)
    const token=releaseId
    const resume=()=>{if(token===releaseId)onDragging?.(false)}
    const changed=!cancel&&op.next&&JSON.stringify(op.before)!==JSON.stringify(op.next)
    let result
    try{
      if(changed)result=commit(op.next,op.before,op.copy?op.name:null)
      else if(op.operation!=='order'){
        updateClips(op.before)
        result=onPreviewDoc?.(op.before)
      }
    }finally{
      if(result?.then)result.then(resume,resume)
      else resume()
    }
  }

  function click(e){
    const button=e.target.closest('[data-nle]')
    if(!button||drag)return
    const code=button.dataset.nle
    const action=code.split(':',1)[0]
    if(action==='addLayer'){onAddLayer?.();return}
    if(action==='seek'){onSeek?.(Number(code.slice(5))*duration);return}
    // Row IDs contain a colon themselves. Read them from the matching row,
    // leaving the action's numeric suffix unambiguous.
    const row=findRow(button)
    if(!row)return
    if(row.cue&&composition()){
      if(action==='clip'){onSeek?.((row.at[0]+row.at[1])*.5*duration);return}
      const next=structuredClone(doc)
      if(editCue(next,row.cue.key,row.cue.index,action))commit(next,doc)
      return
    }
    const name=row.targetName
    if(action==='select'||action==='clip'||action==='order'){
      if(row.editable&&composition()){select(name);return}
      const clip=row.clips[Number(code.slice(code.lastIndexOf(':')+1))]
      if(clip)onSeek?.(clip.start*duration)
      return
    }
    if(!doc){
      if(action==='mute')onToggleStateLayer?.(name,row.trackType==='mod')
      return
    }
    const items=composition()?doc.layers:doc.actors
    const index=items?.findIndex(l=>l.as===name)??-1
    if(index<0)return
    if(action==='dup'){
      const next=duplicate(doc,index)
      if(next)commit(next,doc,next.layers[index+1].as)
      return
    }
    const next=structuredClone(doc)
    const list=composition()?next.layers:next.actors
    const layer=list[index]
    let focus
    if(action==='del'){
      if(index===0&&list[1]?.mod)return
      list.splice(index,1)
      if(name===highlighted)focus=list[Math.max(0,index-1)]?.as
    }else if(action==='lock')layer.colorRole=layer.colorRole==='locked'?'auto':'locked'
    else if(action==='mute'||action==='solo')layer[action]=!layer[action]
    else return
    commit(next,doc,focus)
  }
  function keydown(e){
    if(drag&&e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(null,true);return}
    if(drag||!composition())return
    const row=findRow(e.target)
    if(row?.cue&&e.target.closest('.nleClip')&&['ArrowLeft','ArrowRight','Delete'].includes(e.key)){
      e.preventDefault();e.stopPropagation()
      if(e.key==='Delete'){
        const next=structuredClone(doc)
        editCue(next,row.cue.key,row.cue.index,'del')
        commit(next,doc)
      }else commit(moveCue(doc,{operation:'move',cue:row.cue,free:true,duration},(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.1:.01)/duration),doc)
      return
    }
    if(!row?.editable||!e.target.closest('.nleGrip,.nleRowSelect,.nleClip'))return
    const i=doc.layers.findIndex(l=>l.as===row.targetName)
    if(i<0||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault();e.stopPropagation()
    select(row.targetName)
    const vertical=['ArrowUp','ArrowDown'].includes(e.key)
    const sign=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1
    const next=vertical?reorder(doc,i,clamp(i+(sign>0?2:-1),0,doc.layers.length)):
      moveClip(doc,{index:i,operation:'move',free:true,duration},sign*(e.shiftKey?.1:.01)/duration)
    if(next!==doc)commit(next,doc)
  }
  function clearDrop(){
    if(!host.classList.contains('receiving'))return
    host.classList.remove('receiving')
    if(composition())insertionLine(-1)
    message('')
  }
  function externalDrag(e){
    if(!composition()||!onDropLayer||drag||doc.layers.length>=layerLimit||
      !Array.from(e.dataTransfer?.types??[]).includes(layerType))return
    e.preventDefault()
    const at=fraction(e.clientX),index=insertionIndex(e.clientY)
    if(e.type==='dragover'){
      e.dataTransfer.dropEffect='copy'
      host.classList.add('receiving')
      ui.canvas.style.setProperty('--drop',pct(at))
      insertionLine(index)
      message('Insert · '+seconds(at*duration))
      return
    }
    clearDrop()
    let data
    try{data=JSON.parse(e.dataTransfer.getData(layerType))}catch{return}
    if(typeof data?.blockId==='string'&&data.blockId)onDropLayer({blockId:data.blockId},at,index)
    else if(typeof data?.partId==='string'&&data.partId)onDropLayer({partId:data.partId},at,index)
    else if(Number.isSafeInteger(data?.presetId))onDropLayer({presetId:data.presetId},at,index)
  }
  function mount(container){
    if(host===container)return
    if(drag)finish(null,true)
    host=container
    ui=null
    if(!host)return
    host.addEventListener('pointerdown',pointerDown)
    host.addEventListener('pointermove',pointerMove)
    host.addEventListener('pointerup',e=>finish(e))
    for(const type of ['pointercancel','lostpointercapture'])host.addEventListener(type,e=>finish(e,true))
    host.addEventListener('pointerleave',()=>{hovered=null;onHoverLayer?.(null)})
    host.addEventListener('click',click)
    host.addEventListener('dblclick',e=>{
      const row=findRow(e.target)
      if(row?.editable&&composition()&&e.target.closest('.nleClip'))onSeek?.(row.at[0]*duration)
    })
    host.addEventListener('keydown',keydown)
    host.addEventListener('dragover',externalDrag)
    host.addEventListener('drop',externalDrag)
    host.addEventListener('dragleave',e=>{if(!e.relatedTarget||!host.contains(e.relatedTarget))clearDrop()})
    if(rows.length)rebuild()
  }
  return {mount,setData,render:()=>paintSelection(true),sync,get rows(){return rows}}
}
