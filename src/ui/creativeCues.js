const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const round=x=>+x.toFixed(7)
const shifted=(layer,d)=>({...layer,at:(layer.at??[0,1]).map(t=>round(t+d))})

export function moveMarker(doc,id,delta){
  const original=doc.beats.find(b=>b.id===id)
  let lo=-original.at,hi=1-original.at
  // Keep the entire linked set inside the timeline without changing offsets.
  for(const layer of doc.layers){
    if(layer.beatAnchor!==id||layer.mod)continue
    const [a,b]=layer.at??[0,1]
    lo=Math.max(lo,-a)
    hi=Math.min(hi,1-b)
  }
  const shift=clamp(delta,lo,hi)
  const beats=doc.beats.map(b=>b===original?{...b,at:round(b.at+shift)}:b)
  const layers=doc.layers.map(l=>l.beatAnchor===id&&!l.mod?shifted(l,shift):l)
  return {...doc,beats,layers}
}

export function addMarker(doc,at){
  const list=doc.beats??=[]
  if(list.length>=32)return
  let n=list.length+1
  while(list.some(b=>b.id==='beat-'+n))n++
  const item={id:'beat-'+n,label:'Cue '+n,at:round(clamp(at,0,1)),color:'#38d9ff'}
  list.push(item)
  list.sort((a,b)=>a.at-b.at)
  return item
}

export function cues(doc){
  return ['timeWarp','postFx'].flatMap(key=>(doc[key]??[]).map((clip,index)=>{
    const warp=key==='timeWarp',ink=clip.impactInk!=null
    const label=warp?clip.label||'Time warp':ink?'Impact ink':clip.bloomSpike!=null?'Bloom spike':clip.whiteout!=null?'Whiteout':'Post FX'
    const color=warp?'#77d7fa':ink?'#cf9aff':'#f9c55d'
    return {key,index,id:key+':'+index,label,color,clip}
  }))
}

export function addCue(doc,type,at){
  const warp=type==='hitstop',bloom=type==='bloom'
  const key=warp?'timeWarp':'postFx'
  const list=doc[key]??=[]
  if(list.length>=32)return
  const length=warp ? .06 : bloom ? .1 : .045
  const start=clamp(at-(warp ? .01 : length/2),0,1-length)
  const clip=warp?{rate:.16,rampSeconds:.02,label:'Hit stop'}:bloom?{bloomSpike:2.2,exposure:1.35}:{impactInk:.85,whiteout:.25}
  clip.at=[round(start),round(start+length)]
  list.push(clip)
  return {key,index:list.length-1}
}

export function editCue(doc,key,index,action){
  const list=doc[key],clip=list?.[index]
  if(!clip)return false
  if(action==='del')list.splice(index,1)
  else if(action==='mute')clip.mute=!clip.mute
  else if(action==='dup'&&list.length<32){
    const [a,b]=clip.at
    list.splice(index+1,0,shifted(clip,b+(b-a)<=1?b-a:Math.max(-a,a-b)))
  }else return false
  if(!list.length)delete doc[key]
  return true
}

export function editTiming(doc,field,value){
  const [type,key,i,prop]=field.split(':')
  if(type==='beat'){
    const beat=doc.beats.find(b=>b.id===key)
    if(i==='at')Object.assign(doc,moveMarker(doc,key,Number(value)/doc.duration-beat.at))
    else if(i==='label')beat.label=String(value).trim().slice(0,64)||beat.id
    else if(i==='color')beat.color=value
    return
  }
  const clip=doc[key][Number(i)]
  const [a,b]=clip.at
  const min=Math.min(.01/doc.duration,b-a)
  const n=Number(value)
  if(prop==='start'){
    const start=round(clamp(n/doc.duration,0,1-(b-a)))
    clip.at=[start,round(start+b-a)]
  }
  else if(prop==='length')clip.at=[a,round(clamp(a+n/doc.duration,a+min,1))]
  else clip[prop]=n
}

export function timingEditor(doc,esc,icon){
  const time=(field,label,seconds,min=0,max=doc.duration,step=.001)=>
    `<input type="number" step="${step}" min="${min}" max="${max}" data-precise="${esc(field)}" aria-label="${label}" title="${label}" value="${+seconds.toFixed(4)}">`
  const beats=(doc.beats??[]).map(b=>`
    <div class="crBeatItem">
      <input type="color" aria-label="Marker color" title="Marker color" data-cr-field="beat:${esc(b.id)}:color" value="${esc(b.color??'#f59e0b')}">
      <input type="text" aria-label="Marker name" maxlength="64" data-cr-field="beat:${esc(b.id)}:label" value="${esc(b.label||b.id)}">
      ${time('beat:'+b.id+':at','Marker time (s)',b.at*doc.duration)}
      <button data-cr="delBeat:${esc(b.id)}" title="Delete marker" aria-label="Delete marker">×</button>
    </div>`).join('')
  const entries=cues(doc).map(({key,index,id,label,color,clip})=>{
    const [a,b]=clip.at,d=doc.duration
    const strength=['rate','bloomSpike','impactInk','whiteout','exposure','fadeBlack','rush','impact','vignette'].find(k=>clip[k]!=null)
    const limit={rate:4,bloomSpike:5,exposure:5,rush:1.5,impact:1.5,vignette:2}
    const field='cue:'+id+':'
    return `<div class="crCueRow" style="--cue:${color}">
      <div><button data-cr="seekCue:${id}" title="Go to cue">${esc(label)}</button>
        <button data-cr="muteCue:${id}" title="${clip.mute?'Show':'Hide'} cue">${icon(clip.mute?'hiddenEye':'eye')}</button>
        <button data-cr="dupCue:${id}" title="Clone cue">${icon('copy')}</button>
        <button data-cr="delCue:${id}" title="Delete cue">${icon('trash')}</button></div>
      <div><label>Start · s${time(field+'start','Start (s)',a*d,0,(1-b+a)*d)}</label>
        <label>Length · s${time(field+'length','Length (s)',(b-a)*d,.001,(1-a)*d)}</label>
        ${strength?`<label>${key==='timeWarp'?'Rate':'Strength'}${time(field+strength,strength,clip[strength],strength==='rate'?.01:strength==='exposure'?.1:0,limit[strength]??1,.01)}</label>`:''}</div>
    </div>`
  }).join('')
  return `<div class="crSection crTiming">
    <div class="crRowHead"><h4>Magnetic beats</h4><button class="seg" data-cr="addBeat">+ At playhead</button></div>
    <div class="crBeatList">${beats}</div>
    <div class="crRowHead"><h4>Impact</h4><small>Drag or trim on timeline</small></div>
    <div class="crCueButtons"><button data-cr="feelCue:hitstop">+ Hit stop</button><button data-cr="feelCue:bloom">+ Bloom</button><button data-cr="feelCue:ink">+ Ink</button></div>
    ${entries}
  </div>`
}
