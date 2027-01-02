import {kindLabel} from '../i18n/kindLabel.js'
import {motionText,shotTitle} from './nodeGraphLabels.js'
import {scenePartName} from './sceneText.js'
import {t} from '../i18n/runtime.js'
import {trackColor} from './trackColor.js'
import {cues} from './creativeCues.js'

function groupBy(items,key){
  const groups=new Map()
  for(const item of items??[]){
    const id=item[key]
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(item)
  }
  return groups
}

function sceneRows(rows,d,schedule,duration,scene){
  const display=name=>scene?scenePartName(name.replaceAll('_',' ')):name
  const rawActors=d.actors??[]
  const hasSolo=rawActors.some(a=>a.solo)
  const eventsByActor=groupBy(schedule?.events,'actor')
  for(const a of rawActors){
    const [a0,a1]=a.at??[0,1]
    const muted=Boolean(a.mute)||(hasSolo&&!a.solo)
    const clips=[]
    if(a.rig?.motions?.length){
      for(const [mi,m] of a.rig.motions.entries()){
        clips.push({id:`motion:${a.as}:${mi}`,label:motionText(m.clip),start:m.at[0],end:m.at[1],kind:'motion'})
      }
    }else if(a.spawn){
      clips.push({id:`spawn:${a.as}`,label:`${display(a.as)} ×${a.spawn.count??1} (${a.spawn.pattern||'fan'})`,start:a0,end:a1,kind:'spawn'})
    }else{
      clips.push({id:`actor:${a.as}`,label:display(a.as),start:a0,end:a1,kind:'actor'})
    }
    const events=(eventsByActor.get(a.as)??[])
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
      label:display(a.as),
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
    const byLink=groupBy(schedule?.linksFired,'linkIndex')
    for(const [li,lk] of (d.links??[]).entries()){
      const at=byLink.get(li)?.[0]?.at??0.5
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
        label:`${outcome.barrier||'barrier'} ${t('timeline.break')}`,
        color:'#ef4444'
      })
    }
    rows.push({
      id:'track:links',
      label:t('timeline.linksOutcome'),
      category:'links',
      color:result==='BREAK'?'#ef4444':'#10b981',
      badge:outcome.rule==='integrity'?(result==='BREAK'?t('timeline.break'):t('debug.protect')):null,
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips,
      events:linkEvents
    })
  }
}

function compositionRows(rows,d,duration){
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
    const motionBadge=l.motion?.mode&&l.motion.mode!=='static'?` · ${motionText(l.motion.mode)}`:''
    const beatBadge=l.beatAnchor?` ⚓${l.beatAnchor}`:''
    rows.push({
      id:'layer:'+l.as,
      targetName:l.as,
      label:l.as,
      category:'layer',
      trackType:l.mod?'mod':'layer',
      color:l.mod?'#38d9ff':trackColor(idx),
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
        label:`${l.group?l.group+' / ':''}${l.as}${renderer===l.as||l.group?'':' ('+kindLabel(renderer)+')'}${arrayBadge}${motionBadge}${beatBadge}`,
        start:a0,
        end:a1,
        kind:l.mod?'mod':'layer'
      }],
      events:subEvents
    })
  }
}

function effectRow(rows,d,duration){
  rows.push({
    id:'layer:'+(d.name||'effect'),
    targetName:d.name||'effect',
    label:d.name||t('common.effect'),
    category:'layer',
    color:'#f59e0b',
    at:[0,1],
    muted:false,
    solo:false,
    canMute:false,
    editable:false,
    clips:[{id:'effect:main',label:kindLabel(d.render?.kind||'effect'),start:0,end:1,kind:'layer'}],
    events:(d.events??[]).map(ev=>({at:ev.at,t:+(ev.at*duration).toFixed(3),type:ev.type,label:ev.type,color:'#fb923c'}))
  })
}

export function docFromState(s){
  if(!s)return {level:'effect',name:t('common.effect'),duration:4,render:{kind:'classic'}}
  const layers:import('../core/editorPorts.js').EditableLayer[]=[{as:s.short||t('timeline.main'),effect:{level:'effect',render:{kind:s.kind}},at:[0,1],mute:s.main===false}]
  for(const mod of s.mods??[])layers.push({as:mod,mod:true,effect:{level:'effect',render:{kind:mod}},at:[0,1]})
  return {level:layers.length>1?'composition':'effect',name:s.short||t('common.effect'),duration:s.duration||4,layers,render:{kind:s.kind}}
}

export function buildTrackRows(doc,schedule=null,scene=null){
  const d=doc??{level:'effect',name:t('common.effect'),duration:4}
  const duration=Math.max(1e-4,schedule?.duration??d.duration??4)
  const rows=[]

  if(d.stage||d.fields?.length){
    const clips=[]
    if(d.stage?.preset)clips.push({id:'stage:preset',label:`${t('timeline.stage')} `+d.stage.preset,start:0,end:1,kind:'stage'})
    for(const [i,f] of (d.fields??[]).entries()){
      const [a,b]=f.at??[0,1]
      clips.push({id:`field:${i}`,label:`${f.as||f.type} (${f.type})`,start:a,end:b,kind:'field'})
    }
    rows.push({
      id:'track:stage',
      label:t('timeline.stageFields'),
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

  if(d.level==='scene')sceneRows(rows,d,schedule,duration,scene)
  else if(d.level==='composition')compositionRows(rows,d,duration)
  else effectRow(rows,d,duration)

  const shots=d.shots??schedule?.shots??[]
  if(shots.length){
    rows.push({
      id:'track:camera',
      label:t('timeline.cameraShots'),
      category:'camera',
      color:'#2dd4bf',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips:shots.map((sh,i)=>({id:`shot:${i}`,label:(sh.as||sh.camera)&&shotTitle(sh,scene)||`${t('controls.shot')} ${i+1} (${sh.fov??38}°)`,start:sh.at[0],end:sh.at[1],kind:'camera'})),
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
      label:t('timeline.timeWarpPostFx'),
      category:'post',
      color:'#eab308',
      at:[0,1],
      muted:false,
      solo:false,
      canMute:false,
      editable:false,
      clips:[
        ...warps.map((w,i)=>({id:`warp:${i}`,label:w.label||`${w.rate}${t('timeline.warp')}`,start:w.at[0],end:w.at[1],kind:'warp'})),
        ...postFx.map((pf,i)=>({id:`post:${i}`,label:pf.whiteout?t('timeline.whiteout'):pf.impactInk?t('timeline.impactInk'):pf.bloomSpike?t('timeline.bloom'):t('timeline.postFx'),start:pf.at[0],end:pf.at[1],kind:'post'}))
      ],
      events:[]
    })
  }

  return rows
}
