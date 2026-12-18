const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pct=v=>(Math.max(0,Math.min(1,v))*100).toFixed(4)+'%'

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
        solo:Boolean(a.solo),
        canMute:true,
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
        clips,
        events:linkEvents
      })
    }
  }else if(d.level==='composition'){
    const rawLayers=d.layers??[]
    const hasSolo=rawLayers.some(l=>l.solo)
    for(const l of rawLayers){
      const [a0,a1]=l.at??[0,1]
      const muted=Boolean(l.mute)||(hasSolo&&!l.solo)
      const kind=l.effect?.render?.kind||l.from||l.use||'layer'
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
      rows.push({
        id:'layer:'+l.as,
        targetName:l.as,
        label:l.as,
        category:'layer',
        color:l.mod?'#38d9ff':'#f59e0b',
        at:[a0,a1],
        muted,
        solo:Boolean(l.solo),
        canMute:true,
        clips:[{id:'layer:'+l.as,label:`${l.as} (${kind})`,start:a0,end:a1,kind:l.mod?'mod':'layer'}],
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
      clips:shots.map((sh,i)=>({id:`shot:${i}`,label:sh.as||`Shot ${i+1} (${sh.fov??38}°)`,start:sh.at[0],end:sh.at[1],kind:'camera'})),
      events:[]
    })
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
      clips:[
        ...warps.map((w,i)=>({id:`warp:${i}`,label:w.label||`${w.rate}× warp`,start:w.at[0],end:w.at[1],kind:'warp'})),
        ...postFx.map((pf,i)=>({id:`post:${i}`,label:pf.whiteout?'Whiteout':pf.bloomSpike?'Bloom':'PostFX',start:pf.at[0],end:pf.at[1],kind:'post'}))
      ],
      events:[]
    })
  }

  return rows
}

export function createSequencer({onSeek,onMutateDoc,onToggleStateLayer}={}){
  let host=null
  let currentDoc=null
  let currentSchedule=null
  let currentState=null
  let currentRows=[]
  let totalSec=4

  function mount(container){
    host=container
    if(!host)return
    let scrubbing=false
    const seekFromPointer=e=>{
      const canvas=host.querySelector('.nleTrackCanvas')
      if(!canvas)return
      const box=canvas.getBoundingClientRect()
      if(!box.width)return
      const frac=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))
      onSeek?.(frac*totalSec)
    }
    host.addEventListener('pointerdown',e=>{
      if(!e.target.closest('.nleRuler'))return
      scrubbing=true
      e.target.setPointerCapture?.(e.pointerId)
      seekFromPointer(e)
    })
    host.addEventListener('pointermove',e=>{if(scrubbing)seekFromPointer(e)})
    host.addEventListener('pointerup',()=>{scrubbing=false})
    host.addEventListener('pointercancel',()=>{scrubbing=false})
    host.addEventListener('click',e=>{
      const btn=e.target.closest('[data-nle]')
      if(!btn)return
      const [act,arg,arg2]=btn.dataset.nle.split(':')
      if(act==='seek'){
        onSeek?.(Number(arg)*totalSec+0.0001)
      }else if(act==='mute'||act==='solo'){
        toggleRowFlag(arg,act)
      }else if(act==='clip'){
        const row=currentRows.find(r=>r.id===arg)
        const clip=row?.clips[Number(arg2)]
        if(clip)onSeek?.(clip.start*totalSec+0.0001)
      }
    })
  }

  function toggleRowFlag(rowId,flag){
    if(!currentDoc?.raw){
      if(flag==='mute')onToggleStateLayer?.(rowId.replace(/^layer:/,''))
      return
    }
    const next=structuredClone(currentDoc.raw)
    const name=rowId.replace(/^(layer|actor):/,'')
    const list=next.level==='scene'?next.actors:next.layers
    const target=list?.find(x=>x.as===name)
    if(!target)return
    target[flag]=!target[flag]
    onMutateDoc?.(next)
  }

  function docFromState(s){
    if(!s)return {level:'effect',name:'Effect',duration:4,render:{kind:'classic'}}
    const layers=[{as:s.short||'Main',effect:{level:'effect',render:{kind:s.kind}},at:[0,1],mute:s.main===false}]
    for(const m of s.mods??[])layers.push({as:m,mod:true,effect:{level:'effect',render:{kind:m}},at:[0,1]})
    return {level:layers.length>1?'composition':'effect',name:s.short||'Effect',duration:s.duration||4,layers,render:{kind:s.kind}}
  }

  function setData({doc=null,schedule=null,state=null,duration=4}={}){
    currentDoc=doc
    currentSchedule=schedule
    currentState=state
    totalSec=Math.max(1e-4,duration||schedule?.duration||doc?.resolved?.duration||state?.duration||4)
    const effectiveDoc=doc?.resolved??doc?.raw??docFromState(state)
    currentRows=buildTrackRows(effectiveDoc,schedule)
    render()
  }

  function render(){
    if(!host)return
    const tickCount=Math.max(4,Math.min(12,Math.round(totalSec*2)))
    const rulerTicks=Array.from({length:tickCount+1},(_,i)=>{
      const frac=i/tickCount
      return `<span style="left:${pct(frac)}">${(frac*totalSec).toFixed(2)}s</span>`
    }).join('')
    const headersHtml='<div class="nleRulerHead">Tracks</div>'+currentRows.map(r=>`
      <div class="nleHeadRow" data-row-id="${esc(r.id)}">
        <i class="nleCatDot" style="background:${r.color}"></i>
        <span class="nleRowLabel" title="${esc(r.label)}">${esc(r.label)}</span>
        ${r.badge?`<span class="nleBadge ${r.badge.toLowerCase()}">${esc(r.badge)}</span>`:''}
        ${r.canMute?`<span class="nleMS">
          <button type="button" class="nleTiny ${r.muted?'on':''}" data-nle="mute:${esc(r.id)}" title="Mute">M</button>
          <button type="button" class="nleTiny ${r.solo?'on':''}" data-nle="solo:${esc(r.id)}" title="Solo">S</button>
        </span>`:''}
      </div>`).join('')

    const lanesHtml=currentRows.map(r=>`
      <div class="nleLaneRow ${r.muted?'muted':''}" data-row-id="${esc(r.id)}" style="--track-color:${r.color}">
        ${r.clips.map((c,ci)=>`<button type="button" class="nleClip" data-nle="clip:${esc(r.id)}:${ci}" style="left:${pct(c.start)};width:${pct(Math.max(0.015,c.end-c.start))}" title="${esc(c.label)} (${(c.start*totalSec).toFixed(2)}s–${(c.end*totalSec).toFixed(2)}s)"><span>${esc(c.label)}</span></button>`).join('')}
        ${r.events.map(ev=>`<button type="button" class="nleDiamond" data-nle="seek:${ev.at}" style="left:${pct(ev.at)};--diamond-color:${ev.color}" title="${esc(ev.label)} @ ${ev.t}s"></button>`).join('')}
      </div>`).join('')

    host.innerHTML=`<div class="nleGrid">
      <div class="nleHeaders">${headersHtml}</div>
      <div class="nleTrackScroll">
        <div class="nleTrackCanvas">
          <div class="nleRuler" title="Drag to scrub timeline">${rulerTicks}</div>
          <div class="nlePlayhead" aria-hidden="true"></div>
          ${lanesHtml}
        </div>
      </div>
    </div>`
  }

  function sync(seconds,total,viewZoom=1,scrollLeft=0){
    if(!host)return
    const p=Math.max(0,Math.min(1,seconds/Math.max(1e-5,total||totalSec)))
    const canvas=host.querySelector('.nleTrackCanvas')
    const scroller=host.querySelector('.nleTrackScroll')
    const head=host.querySelector('.nlePlayhead')
    if(canvas)canvas.style.width=(viewZoom*100)+'%'
    if(scroller&&Math.abs(scroller.scrollLeft-scrollLeft)>1)scroller.scrollLeft=scrollLeft
    if(head)head.style.left=pct(p)
    for(const evEl of host.querySelectorAll('.nleDiamond')){
      const at=Number(evEl.dataset.nle.split(':')[1])
      evEl.classList.toggle('firing',Math.abs(p-at)*totalSec<0.14)
    }
  }

  return {
    mount,
    setData,
    sync,
    get rows(){return currentRows}
  }
}
