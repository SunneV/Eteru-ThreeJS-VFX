import {t,label,formatNumber} from '../i18n/runtime.js'
import {unit} from './units.js'
import {motionText,weaponTitle} from './nodeGraphLabels.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'

const pretty=x=>esc(x).replace(/^\d+[_-]|^blk-/,'').replace(/[_-]/g,' ')
const clock=(t,duration)=>formatNumber(t*duration,2,2)+unit('s')
const overlaps=(n,shot)=>!shot||n.at[0]<shot.at[1]&&n.at[1]>shot.at[0]
const span=(n,duration)=>n.at.map(t=>clock(t,duration)).join(' – ')
const vector=v=>Array.isArray(v)&&v.every(Number.isFinite)?v.map(x=>formatNumber(x)).join(' · '):''

export function shotAt(shots,time){
  return shots.findLastIndex(s=>s.at[0]<=time+1e-8)
}

export function shotBar(shots,i,duration){
  const shot=shots[i]
  const move=(d,title,arrow)=>'<button type="button" class="flat" data-ng="shot:'+d+'" title="'+title+'" aria-label="'+title+'"'+
    (shots[i+d]?'':' disabled')+'>'+icon(arrow)+'</button>'
  const ticks=shots.map((s,k)=>{
    const label=th('nodes.shotAt',{index:k+1})+' · '+pretty(s.displayName??s.as??s.camera)+' · '+span(s,duration)
    return '<button type="button" data-ng="cut:'+k+'" aria-label="'+label+'" title="'+label+'" aria-current="'+(i===k)+'"></button>'
  }).join('')
  return move(-1,th('nodes.previous'),'left')+'<button type="button" class="ngShotTitle" data-ng="cut:'+i+'" title="'+th('nodes.seekTo',{time:span(shot,duration)})+'">'+
    '<time>'+(i+1)+' / '+shots.length+'</time><b>'+pretty(shot.displayName||shot.as||shot.camera||t('nodes.shot'))+'</b><time>'+span(shot,duration)+'</time></button>'+
    move(1,th('nodes.next'),'right')+'<div class="ngCuts">'+ticks+'</div>'
}

function point(model,ref,label){
  if(typeof ref==='string'){
    const [name,port]=ref.split('.')
    const node=model.byId.get(name==='stage'?'stage:main':'actor:'+name)
    if(node)return {node,label:port?label+' · '+pretty(motionText(port)):label}
  }
  return {title:label,label:vector(ref)||th('nodes.world')}
}

export function sceneMap(model,selected,duration,shot){
  const cast=[],rows=[],links=new Map()
  const push=(id,side,peer,label)=>{
    if(!links.has(id))links.set(id,[new Map(),new Map()])
    const peers=links.get(id)[side]
    if(!peers.has(peer))peers.set(peer,{node:model.byId.get(peer),ports:new Set()})
    const name=label.replace(/^(From|To) · /,'')
    peers.get(peer).ports.add(name===label?label:motionText(name))
  }
  for(const e of model.edges){
    if(e.toNode==='camera:postfx')continue
    if(e.toNode==='outcome:gate'&&!overlaps(model.byId.get(e.toNode),shot))continue
    const name=/^(From|To) · /.test(e.label)?e.label:e.displayLabel??e.label
    push(e.toNode,0,e.fromNode,name)
    push(e.fromNode,1,e.toNode,name)
  }

  function card(n,detail,cls=''){
    const flag=n.muted?' · '+th('nodes.muted'):n.solo?' · '+th('nodes.solo'):''
    return '<button type="button" data-node-id="'+esc(n.id)+'" aria-pressed="'+(selected.id===n.id)+'" class="ngNode '+cls+(selected.id===n.id?' selected':'')+
      (n.muted?' muted':'')+'" title="'+esc(n.displayTitle??n.title)+' · '+esc(n.displaySubtitle??n.subtitle)+' · '+span(n,duration)+'">'+
      '<b>'+pretty(n.displayTitle??n.title)+'</b><small>'+detail+flag+'</small></button>'
  }
  function end(p){
    if(p.node?.role==='outcome')return card(p.node,span(p.node,duration),'ngEndpoint')
    return p.node?card(p.node,p.label||[...p.ports].map(pretty).join(' · '),'ngEndpoint'):
      '<div class="ngWorld"><b>'+p.title+'</b><small>'+p.label+'</small></div>'
  }
  function lane(node,sources,targets,detail,mode=''){
    const action=card(node,detail,'ngAction')
    return '<div class="ngLane '+mode+'"><div class="ngSource">'+sources.map(end).join('')+'</div>'+
      action+'<div class="ngTarget">'+targets.map(end).join('')+'</div></div>'
  }
  let camera=''
  for(const n of model.nodes){
    // Show the result once, at the end of the barrier row.
    if(!overlaps(n,shot)||(shot&&n.role==='outcome'))continue
    if(n.role==='camera'&&shot){
      // A shot taken by an effect has no eye and aim of its own.
      const eye=[point(model,shot.camera??shot.eyeAnchor??shot.path?.[0]??shot.eye,th('nodes.eye'))]
      const aim=shot.camera?[]:[point(model,shot.aimPath?.[0]??shot.aim,th('nodes.aim'))]
      if(shot.eyeToAnchor&&shot.eyeToAnchor!==shot.eyeAnchor)eye.push(point(model,shot.eyeToAnchor,th('nodes.endPoint')))
      if(shot.path)eye.push(point(model,shot.path.at(-1),th('nodes.endPoint')))
      if(shot.aimPath)aim.push(point(model,shot.aimPath.at(-1),th('nodes.endPoint')))
      else if(typeof shot.aimTo==='string'&&shot.aimTo!==shot.aim)aim.push(point(model,shot.aimTo,th('nodes.endPoint')))
      const lens=shot.fov?formatNumber(shot.fov)+'°'+(shot.fovTo?' → '+formatNumber(shot.fovTo)+'°':''):t('nodes.camera')
      camera=lane(n,eye,aim,esc(lens)+' · '+pretty(shot.ease?label('creativeMotion',motionText(shot.ease)):t('nodes.shot')),'ngLens')
      continue
    }
    if(n.role==='rig'||n.role==='stage'||n.role==='camera'){
      cast.push(card(n,pretty(weaponTitle(n.meta?.rig?.weapon)||n.displaySubtitle||n.subtitle),'ngCastCard'))
      continue
    }
    const peers=links.get(n.id)
    const from=peers?[...peers[0].values()]:[],to=peers?[...peers[1].values()]:[]
    const priority=(from.length?1:0)+(to.length?1:0)
    const coords=vector(n.meta?.position)
    if(!from.length&&coords)from.push({title:th('nodes.world'),label:coords})
    const [a,b]=shot?.at??[0,1]
    const fraction=t=>100*Math.max(0,Math.min(1,(t-a)/Math.max(1e-8,b-a)))
    const [start,end]=n.at.map(fraction)
    const detail='<time>'+span(n,duration)+'</time><i class="ngWindow" aria-hidden="true" style="--start:'+start+'%;--end:'+end+'%"></i>'
    rows.push({priority,start:n.at[0],html:lane(n,from,to,detail)})
  }
  rows.sort((a,b)=>(shot?b.priority-a.priority:0)||a.start-b.start)
  return '<div class="ngMap"><div class="ngCast">'+cast.join('')+'</div>'+
    '<div class="ngLane ngColumns"><span>'+th('nodes.source')+'</span><span>'+th('nodes.effect')+' · '+rows.length+'</span><span>'+th('nodes.target')+'</span></div>'+
    rows.map(row=>row.html).join('')+camera+'</div>'
}
