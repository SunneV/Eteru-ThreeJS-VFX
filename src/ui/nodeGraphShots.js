import {icon} from './icons.js'

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pretty=x=>esc(x).replace(/^\d+[_-]|^blk-/,'').replace(/[_-]/g,' ')
const clock=(t,duration)=>(t*duration).toFixed(2)+'s'
const overlaps=(n,shot)=>!shot||n.at[0]<shot.at[1]&&n.at[1]>shot.at[0]
const span=(n,duration)=>n.at.map(t=>clock(t,duration)).join(' – ')
const vector=v=>Array.isArray(v)&&v.every(Number.isFinite)?v.map(x=>Number(x.toFixed(2))).join(' · '):''

export function shotAt(shots,time){
  return shots.findLastIndex(s=>s.at[0]<=time+1e-8)
}

export function shotBar(shots,i,duration){
  const shot=shots[i]
  const move=(d,title,arrow)=>'<button type="button" class="flat" data-ng="shot:'+d+'" title="'+title+'" aria-label="'+title+'"'+
    (shots[i+d]?'':' disabled')+'>'+icon(arrow)+'</button>'
  const ticks=shots.map((s,k)=>{
    const label='Shot '+(k+1)+' · '+pretty(s.as)+' · '+span(s,duration)
    return '<button type="button" data-ng="cut:'+k+'" aria-label="'+label+'" title="'+label+'" aria-current="'+(i===k)+'"></button>'
  }).join('')
  return move(-1,'Previous shot','left')+'<button type="button" class="ngShotTitle" data-ng="cut:'+i+'" title="Seek to '+span(shot,duration)+'">'+
    '<time>'+(i+1)+' / '+shots.length+'</time><b>'+pretty(shot.as||'Shot')+'</b><time>'+span(shot,duration)+'</time></button>'+
    move(1,'Next shot','right')+'<div class="ngCuts">'+ticks+'</div>'
}

function point(model,ref,label){
  if(typeof ref==='string'){
    const [name,port]=ref.split('.')
    const node=model.byId.get(name==='stage'?'stage:main':'actor:'+name)
    if(node)return {node,label:label+' · '+pretty(port)}
  }
  return {title:label,label:vector(ref)||'World'}
}

export function sceneMap(model,selected,duration,shot){
  const cast=[],rows=[],links=new Map()
  const push=(id,side,peer,label)=>{
    if(!links.has(id))links.set(id,[new Map(),new Map()])
    const peers=links.get(id)[side]
    if(!peers.has(peer))peers.set(peer,{node:model.byId.get(peer),ports:new Set()})
    peers.get(peer).ports.add(label.replace(/^(From|To) · /,''))
  }
  for(const e of model.edges){
    if(e.toNode==='camera:postfx')continue
    if(e.toNode==='outcome:gate'&&!overlaps(model.byId.get(e.toNode),shot))continue
    push(e.toNode,0,e.fromNode,e.label)
    push(e.fromNode,1,e.toNode,e.label)
  }

  function card(n,detail,cls=''){
    const flag=n.muted?' · Muted':n.solo?' · Solo':''
    return '<button type="button" data-node-id="'+esc(n.id)+'" aria-pressed="'+(selected.id===n.id)+'" class="ngNode '+cls+(selected.id===n.id?' selected':'')+
      (n.muted?' muted':'')+'" title="'+esc(n.title)+' · '+esc(n.subtitle)+' · '+span(n,duration)+'">'+
      '<b>'+pretty(n.title)+'</b><small>'+detail+flag+'</small></button>'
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
      const eye=[point(model,shot.eyeAnchor??shot.eye,'Eye')]
      const aim=[point(model,shot.aim,'Aim')]
      if(shot.eyeToAnchor&&shot.eyeToAnchor!==shot.eyeAnchor)eye.push(point(model,shot.eyeToAnchor,'End'))
      if(typeof shot.aimTo==='string'&&shot.aimTo!==shot.aim)aim.push(point(model,shot.aimTo,'End'))
      const lens=shot.fov?[shot.fov,shot.fovTo].filter(Boolean).map(v=>Number(v)+'°').join(' → '):'Camera'
      camera=lane(n,eye,aim,esc(lens)+' · '+pretty(shot.ease||'Shot'),'ngLens')
      continue
    }
    if(['rig','stage','camera'].includes(n.role)){
      cast.push(card(n,pretty(n.meta?.rig?.weapon||n.subtitle),'ngCastCard'))
      continue
    }
    const [before,after]=links.get(n.id)||[[],[]]
    const from=[...before.values()],to=[...after.values()]
    const priority=(from.length?1:0)+(to.length?1:0)
    const coords=vector(n.meta?.position)
    if(!from.length&&coords)from.push({title:'World',label:coords})
    const [a,b]=shot?.at??[0,1]
    const fraction=t=>100*Math.max(0,Math.min(1,(t-a)/Math.max(1e-8,b-a)))
    const [start,end]=n.at.map(fraction)
    const detail='<time>'+span(n,duration)+'</time><i class="ngWindow" aria-hidden="true" style="--start:'+start+'%;--end:'+end+'%"></i>'
    rows.push({priority,start:n.at[0],html:lane(n,from,to,detail)})
  }
  rows.sort((a,b)=>(shot?b.priority-a.priority:0)||a.start-b.start)
  return '<div class="ngMap"><div class="ngCast">'+cast.join('')+'</div>'+
    '<div class="ngLane ngColumns"><span>Source</span><span>Effect · '+rows.length+'</span><span>Target</span></div>'+
    rows.map(row=>row.html).join('')+camera+'</div>'
}
